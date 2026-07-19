import * as THREE from "three";
import { AudioManager } from "../core/AudioManager";
import { InputManager } from "../core/InputManager";
import { Frog } from "../entities/Frog";
import { UIController } from "../ui/UIController";
import { LEVELS } from "./levels";
import {
  calculateScore,
  isLevelComplete,
  isSafeTile,
  isValidTarget,
  loseLife,
  movePosition,
  positionKey,
  tileAt,
} from "./logic";
import { SaveSystem } from "./SaveSystem";
import type {
  CollectibleDefinition,
  Direction,
  GamePhase,
  GridPosition,
  HazardDefinition,
  TileDefinition,
} from "./types";

const CELL = 1.28;
const BASE_Y = 0.05;
const MAX_DELTA = 1 / 20;
const SINK_VISUAL_DURATION = 3.6;
const SINK_FAIL_AFTER = 3.25;

interface TileView {
  definition: TileDefinition;
  group: THREE.Group;
  baseX: number;
  baseY: number;
}

interface CollectibleView {
  definition: CollectibleDefinition;
  group: THREE.Group;
  collected: boolean;
}

interface HazardView {
  definition: HazardDefinition;
  group: THREE.Group;
  active: boolean;
}

interface Ripple {
  mesh: THREE.Mesh;
  life: number;
}

const THEME = {
  day: {
    sky: 0xcdf0df,
    waterA: new THREE.Color(0x287c8e),
    waterB: new THREE.Color(0x4cb7c5),
    fog: 0xcdf0df,
    light: 0xfff1c7,
  },
  sunset: {
    sky: 0xf6c4a5,
    waterA: new THREE.Color(0x286f83),
    waterB: new THREE.Color(0x56a9b3),
    fog: 0xf4c4a6,
    light: 0xffd19d,
  },
  night: {
    sky: 0x152f49,
    waterA: new THREE.Color(0x173f55),
    waterB: new THREE.Color(0x287c8e),
    fog: 0x152f49,
    light: 0xbad8ff,
  },
} as const;

export class PondGame {
  private readonly scene = new THREE.Scene();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.OrthographicCamera(-7, 7, 5, -5, 0.1, 80);
  private readonly save = new SaveSystem();
  private readonly audio: AudioManager;
  private readonly ui: UIController;
  private readonly input: InputManager;
  private readonly resizeObserver: ResizeObserver;
  private readonly levelRoot = new THREE.Group();
  private readonly frog = new Frog();
  private readonly tileViews = new Map<string, TileView>();
  private readonly collectibleViews = new Map<string, CollectibleView>();
  private readonly hazardViews: HazardView[] = [];
  private readonly ripples: Ripple[] = [];
  private readonly sinkingStarts = new Map<string, number>();
  private readonly waterUniforms = {
    uTime: { value: 0 },
    uColorA: { value: THEME.day.waterA.clone() },
    uColorB: { value: THEME.day.waterB.clone() },
  };
  private readonly reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  private phase: GamePhase = "menu";
  private levelIndex = 0;
  private level = LEVELS[0];
  private position: GridPosition = { ...LEVELS[0].start };
  private checkpoint: GridPosition = { ...LEVELS[0].start };
  private lives = 3;
  private collected = { flies: 0, goldenFlies: 0, fireflies: 0 };
  private elapsed = 0;
  private cleanJumps = 0;
  private jumping = false;
  private jumpElapsed = 0;
  private jumpDuration = 0.34;
  private jumpStart = new THREE.Vector3();
  private jumpEnd = new THREE.Vector3();
  private jumpTarget: GridPosition | null = null;
  private queuedDirection: Direction | null = null;
  private invulnerableUntil = 0;
  private cameraTarget = new THREE.Vector3();
  private cameraLookAhead = 3.15;
  private animationFrame = 0;
  private destroyed = false;
  private lastTime = 0;

  constructor(private readonly root: HTMLElement) {
    this.ui = new UIController(root, {
      start: () => this.start(),
      toggleMute: () => this.toggleMute(),
      togglePause: () => this.togglePause(),
      restart: () => this.restart(),
      nextLevel: () => this.nextLevel(),
      move: (direction) => this.move(direction),
    });
    this.audio = new AudioManager(this.save.data.muted);
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.detectHighQuality(),
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, this.detectHighQuality() ? 1.75 : 1.25),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = this.detectHighQuality();
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    this.ui.canvasHost.appendChild(this.renderer.domElement);
    this.scene.add(this.levelRoot);
    this.scene.add(this.frog.group);
    this.setupLights();
    this.ui.showMenu(true);
    this.loadLevel(0, false);

    this.input = new InputManager(this.ui.canvasHost, {
      onMove: (direction) => this.move(direction),
      onPause: () => this.togglePause(),
      onRestart: () => this.restart(),
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.root);
    document.addEventListener("visibilitychange", this.handleVisibility);
    this.resize();
    this.updateUI();
    this.animationFrame = requestAnimationFrame(this.loop);
  }

  private readonly loop = (time: number) => {
    if (this.destroyed) return;
    const rawDelta = this.lastTime ? (time - this.lastTime) / 1000 : 0;
    this.lastTime = time;
    const delta = Math.min(MAX_DELTA, rawDelta);
    this.update(delta, time / 1000);
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.loop);
  };

  private setupLights() {
    const hemisphere = new THREE.HemisphereLight(0xe4fbff, 0x496d46, 2.2);
    hemisphere.name = "hemisphere";
    this.scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(0xfff1c7, 3.4);
    sun.name = "sun";
    sun.position.set(7, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0x7fe5dd, 1.15);
    fill.position.set(-8, 6, -10);
    this.scene.add(fill);
  }

  private loadLevel(index: number, withIntro = true) {
    this.levelIndex = index;
    this.level = LEVELS[index];
    this.disposeLevel();
    this.position = { ...this.level.start };
    this.checkpoint = { ...this.level.start };
    this.collected = { flies: 0, goldenFlies: 0, fireflies: 0 };
    this.elapsed = 0;
    this.cleanJumps = 0;
    this.jumping = false;
    this.queuedDirection = null;
    this.sinkingStarts.clear();
    this.buildEnvironment();
    this.frog.group.position.copy(this.worldPosition(this.position));
    this.frog.group.visible = true;
    this.frog.group.rotation.set(0, Math.PI, 0);
    this.cameraTarget.set(0, 0, -3 * CELL);
    this.positionCamera(true);
    if (withIntro) {
      this.phase = "intro";
      this.ui.hideStatus();
      this.ui.showIntro(index, this.level.name, this.level.subtitle);
      window.setTimeout(() => {
        if (this.phase === "intro") {
          this.phase = "playing";
          this.updateUI();
        }
      }, this.reducedMotion ? 300 : 1600);
    }
    this.updateUI();
  }

  private buildEnvironment() {
    const palette = THEME[this.level.theme];
    this.scene.background = new THREE.Color(palette.sky);
    this.scene.fog = new THREE.Fog(palette.fog, 16, 34);
    this.waterUniforms.uColorA.value.copy(palette.waterA);
    this.waterUniforms.uColorB.value.copy(palette.waterB);
    const sun = this.scene.getObjectByName("sun") as THREE.DirectionalLight;
    if (sun) sun.color.setHex(palette.light);

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(
        (this.level.width + 6) * CELL,
        (this.level.height + 6) * CELL,
        36,
        48,
      ),
      new THREE.ShaderMaterial({
        uniforms: this.waterUniforms,
        vertexShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vUv = uv;
            vec3 p = position;
            float wave = sin((p.x * 2.2) + uTime * 1.25) * .035
              + cos((p.y * 1.7) - uTime * .95) * .025;
            p.z += wave;
            vWave = wave;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform float uTime;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            float bands = sin(vUv.y * 42.0 + uTime * .7 + sin(vUv.x * 13.0)) * .035;
            float glow = smoothstep(.08, .78, vUv.x) * .08;
            vec3 color = mix(uColorA, uColorB, vUv.y * .48 + .34 + bands + glow + vWave);
            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.34, -((this.level.height - 1) * CELL) / 2);
    water.receiveShadow = true;
    this.levelRoot.add(water);

    this.level.tiles.forEach((definition) => {
      const view = this.createTile(definition);
      this.tileViews.set(positionKey(definition), view);
      this.levelRoot.add(view.group);
    });
    this.level.collectibles.forEach((definition) => {
      const view = this.createCollectible(definition);
      this.collectibleViews.set(positionKey(definition), view);
      this.levelRoot.add(view.group);
    });
    this.level.hazards.forEach((definition) => {
      const view = this.createFish(definition);
      this.hazardViews.push(view);
      this.levelRoot.add(view.group);
    });
    this.addPondDetails();
  }

  private createTile(definition: TileDefinition): TileView {
    const group = new THREE.Group();
    const position = this.worldPosition(definition);
    group.position.copy(position);
    const baseX = position.x;
    let baseY = BASE_Y;

    if (definition.kind === "grass" || definition.kind === "home") {
      const soil = this.standardMesh(
        new THREE.BoxGeometry(CELL * 1.04, 0.38, CELL * 1.04),
        0x805947,
      );
      soil.position.y = -0.18;
      group.add(soil);
      const turf = this.standardMesh(
        new THREE.BoxGeometry(CELL * 1.02, 0.22, CELL * 1.02),
        definition.kind === "home" ? 0x79bd68 : 0x69b96b,
      );
      turf.position.y = 0.06;
      group.add(turf);
      if (definition.kind === "home" && definition.x === 0) {
        const arch = new THREE.Group();
        const mound = this.standardMesh(
          new THREE.SphereGeometry(0.58, 18, 12),
          0x8d664d,
        );
        mound.scale.set(1.28, 0.82, 0.86);
        mound.position.set(0, 0.46, -0.08);
        arch.add(mound);
        const door = this.standardMesh(
          new THREE.CircleGeometry(0.29, 20),
          0x17333a,
          false,
        );
        door.position.set(0, 0.39, 0.43);
        arch.add(door);
        const leaf = this.standardMesh(
          new THREE.SphereGeometry(0.18, 12, 8),
          0xffd166,
          false,
        );
        leaf.scale.set(1.4, 0.35, 0.7);
        leaf.position.set(0, 1.02, 0);
        leaf.rotation.z = -0.45;
        arch.add(leaf);
        group.add(arch);
      }
      return { definition, group, baseX, baseY };
    }

    if (definition.kind === "turtle") {
      const shell = this.standardMesh(
        new THREE.SphereGeometry(0.48, 16, 10),
        0x4e8d66,
      );
      shell.scale.set(1.15, 0.43, 0.82);
      shell.position.y = 0.08;
      group.add(shell);
      const shellTop = this.standardMesh(
        new THREE.SphereGeometry(0.34, 12, 8),
        0x7abf71,
      );
      shellTop.scale.set(1.2, 0.38, 0.8);
      shellTop.position.y = 0.25;
      group.add(shellTop);
      const head = this.standardMesh(
        new THREE.SphereGeometry(0.16, 12, 8),
        0x9bd47d,
      );
      head.position.set(0, 0.1, -0.48);
      group.add(head);
      [-1, 1].forEach((side) => {
        const eye = this.standardMesh(
          new THREE.SphereGeometry(0.025, 8, 6),
          0x17333a,
          false,
        );
        eye.position.set(side * 0.06, 0.15, -0.62);
        group.add(eye);
      });
      baseY = 0.04;
      return { definition, group, baseX, baseY };
    }

    const colors =
      definition.kind === "checkpoint"
        ? [0x77cc73, 0xffd166]
        : definition.kind === "sinking-lily"
          ? [0x5aa861, 0x8edc82]
          : [0x69b96b, 0x9bdc7b];
    const pad = this.standardMesh(
      new THREE.CylinderGeometry(0.52, 0.58, 0.13, 28),
      colors[0],
    );
    pad.position.y = 0.01;
    group.add(pad);
    const padInset = this.standardMesh(
      new THREE.CylinderGeometry(0.41, 0.47, 0.035, 28),
      colors[1],
      false,
    );
    padInset.position.y = 0.09;
    group.add(padInset);
    const notch = this.standardMesh(
      new THREE.BoxGeometry(0.22, 0.08, 0.35),
      this.level.theme === "night" ? 0x173f55 : 0x287c8e,
      false,
    );
    notch.position.set(0.36, 0.1, 0.14);
    notch.rotation.y = -0.56;
    group.add(notch);
    if (definition.flower || definition.kind === "checkpoint") {
      this.addFlower(group, definition.kind === "checkpoint" ? 0xffd166 : 0xf28cb1);
    }
    if (definition.kind === "checkpoint") {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.66, 0.035, 8, 32),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          transparent: true,
          opacity: 0.75,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.13;
      ring.name = "checkpoint-ring";
      group.add(ring);
    }
    return { definition, group, baseX, baseY };
  }

  private createCollectible(
    definition: CollectibleDefinition,
  ): CollectibleView {
    const group = new THREE.Group();
    group.position.copy(this.worldPosition(definition));
    group.position.y = 0.78;
    const color =
      definition.kind === "golden-fly"
        ? 0xffd166
        : definition.kind === "firefly"
          ? 0xb9ff83
          : 0x273f43;
    const body = this.standardMesh(
      new THREE.SphereGeometry(0.09, 12, 8),
      color,
      false,
      definition.kind !== "fly" ? color : undefined,
    );
    body.scale.set(0.74, 0.72, 1.25);
    group.add(body);
    [-1, 1].forEach((side) => {
      const wing = this.standardMesh(
        new THREE.SphereGeometry(0.075, 10, 6),
        0xfff7e8,
        false,
      );
      wing.scale.set(0.35, 0.9, 1.2);
      wing.position.set(side * 0.095, 0.045, 0);
      wing.rotation.z = side * 0.62;
      wing.material.transparent = true;
      wing.material.opacity = 0.82;
      wing.name = `wing-${side}`;
      group.add(wing);
    });
    if (definition.kind !== "fly") {
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          color,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        }),
      );
      glow.scale.set(0.8, 0.8, 0.8);
      group.add(glow);
    }
    return { definition, group, collected: false };
  }

  private createFish(definition: HazardDefinition): HazardView {
    const group = new THREE.Group();
    group.position.copy(this.worldPosition(definition));
    group.position.y = -0.6;
    const body = this.standardMesh(
      new THREE.SphereGeometry(0.28, 14, 9),
      0xf28c77,
    );
    body.scale.set(0.74, 0.9, 1.35);
    group.add(body);
    const tail = this.standardMesh(
      new THREE.ConeGeometry(0.22, 0.36, 3),
      0xffd166,
    );
    tail.position.z = 0.42;
    tail.rotation.x = Math.PI / 2;
    group.add(tail);
    const eye = this.standardMesh(
      new THREE.SphereGeometry(0.04, 8, 6),
      0x17333a,
      false,
    );
    eye.position.set(0.12, 0.13, -0.22);
    group.add(eye);
    return { definition, group, active: false };
  }

  private addPondDetails() {
    const startZ = 1.2;
    const endZ = -(this.level.height + 0.6) * CELL;
    const night = this.level.theme === "night";
    for (let index = 0; index < 22; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const progress = index / 21;
      const group = new THREE.Group();
      group.position.set(
        side * (this.level.width * CELL * 0.58 + (index % 3) * 0.12),
        -0.12,
        THREE.MathUtils.lerp(startZ, endZ, progress),
      );
      const stemCount = 2 + (index % 3);
      for (let stemIndex = 0; stemIndex < stemCount; stemIndex += 1) {
        const stem = this.standardMesh(
          new THREE.CapsuleGeometry(0.025, 0.52 + stemIndex * 0.08, 3, 6),
          0x4a8b55,
          false,
        );
        stem.position.set((stemIndex - 1) * 0.08, 0.28, stemIndex * 0.03);
        stem.rotation.z = (stemIndex - 1) * 0.12;
        stem.name = "reed";
        group.add(stem);
      }
      this.levelRoot.add(group);
    }

    for (let index = 0; index < (night ? 28 : 12); index += 1) {
      const mote = new THREE.Mesh(
        new THREE.SphereGeometry(night ? 0.028 : 0.018, 6, 4),
        new THREE.MeshBasicMaterial({
          color: night ? 0xffe992 : 0xffffff,
          transparent: true,
          opacity: night ? 0.9 : 0.42,
        }),
      );
      const seed = (index * 1.618) % 1;
      mote.position.set(
        (seed - 0.5) * this.level.width * CELL * 1.4,
        0.5 + (index % 5) * 0.34,
        -((index * 2.73) % this.level.height) * CELL,
      );
      mote.name = "mote";
      this.levelRoot.add(mote);
    }
  }

  private addFlower(group: THREE.Group, color: number) {
    const flower = new THREE.Group();
    flower.position.set(-0.2, 0.18, 0.12);
    for (let index = 0; index < 6; index += 1) {
      const petal = this.standardMesh(
        new THREE.SphereGeometry(0.075, 10, 6),
        color,
        false,
      );
      petal.scale.set(1, 0.32, 0.62);
      petal.position.set(
        Math.cos((index / 6) * Math.PI * 2) * 0.09,
        0,
        Math.sin((index / 6) * Math.PI * 2) * 0.09,
      );
      petal.rotation.y = (index / 6) * Math.PI * 2;
      flower.add(petal);
    }
    const center = this.standardMesh(
      new THREE.SphereGeometry(0.055, 10, 6),
      0xffd166,
      false,
    );
    center.position.y = 0.03;
    flower.add(center);
    group.add(flower);
  }

  private update(delta: number, time: number) {
    this.waterUniforms.uTime.value = time;
    const active = this.phase === "playing";
    if (active) this.elapsed += delta;
    this.updateTiles(delta, time);
    this.updateCollectibles(time);
    this.updateHazards(time);
    this.updateRipples(delta);

    if (this.jumping) this.updateJump(delta);
    this.frog.update(delta, time, this.jumping, this.jumpElapsed / this.jumpDuration);

    if (active && !this.jumping) this.checkSinking(time);
    if (time < this.invulnerableUntil) {
      this.frog.group.visible = Math.floor(time * 10) % 2 === 0;
    } else {
      this.frog.group.visible = true;
    }

    this.positionCamera(false, delta);
    if (active && Math.floor(this.elapsed * 10) % 5 === 0) this.updateUI();
  }

  private updateTiles(_delta: number, time: number) {
    this.tileViews.forEach((view, key) => {
      const { definition, group, baseX, baseY } = view;
      if (definition.kind === "moving-lily") {
        group.position.x = baseX + Math.sin(time * 0.75 + (definition.phase ?? 0)) * 0.15;
      }
      if (definition.kind === "turtle") {
        group.position.x = baseX + Math.sin(time * 0.58 + (definition.phase ?? 0)) * 0.18;
        group.position.y = baseY + Math.sin(time * 1.1 + (definition.phase ?? 0)) * 0.035;
      }
      const sinkingStart = this.sinkingStarts.get(key);
      if (sinkingStart !== undefined) {
        const progress = THREE.MathUtils.clamp(
          (time - sinkingStart) / SINK_VISUAL_DURATION,
          0,
          1,
        );
        group.position.y = baseY - progress * 0.52;
        group.rotation.z = Math.sin(progress * Math.PI) * 0.12;
      }
      const checkpointRing = group.getObjectByName("checkpoint-ring");
      if (checkpointRing) {
        checkpointRing.rotation.z = time * 0.42;
        const scale = 1 + Math.sin(time * 3) * 0.06;
        checkpointRing.scale.setScalar(scale);
      }
      group.children
        .filter((child) => child.name === "reed")
        .forEach((reed, index) => {
          reed.rotation.z += Math.sin(time * 0.8 + index) * 0.0006;
        });
    });

    const currentView = this.tileViews.get(positionKey(this.position));
    if (!this.jumping && currentView) {
      const kind = currentView.definition.kind;
      if (kind === "moving-lily" || kind === "turtle") {
        this.frog.group.position.x = currentView.group.position.x;
        this.frog.group.position.y = currentView.group.position.y;
      }
    }
  }

  private updateCollectibles(time: number) {
    this.collectibleViews.forEach((view, key) => {
      if (view.collected) return;
      view.group.position.y = 0.76 + Math.sin(time * 3.4 + view.definition.x) * 0.1;
      view.group.rotation.y = time * 1.6;
      view.group.children.forEach((child) => {
        if (child.name.startsWith("wing")) {
          child.rotation.z =
            (child.name.endsWith("-1") ? -1 : 1) *
            (0.48 + Math.sin(time * 17) * 0.22);
        }
      });
      if (
        this.phase === "playing" &&
        !this.jumping &&
        key === positionKey(this.position)
      ) {
        this.collect(view);
      }
    });

    this.levelRoot.children
      .filter((child) => child.name === "mote")
      .forEach((mote, index) => {
        mote.position.y += Math.sin(time * 1.2 + index) * 0.0008;
        mote.position.x += Math.cos(time * 0.7 + index) * 0.0005;
      });
  }

  private updateHazards(time: number) {
    this.hazardViews.forEach((view) => {
      const cycle = (time + view.definition.phase) % view.definition.period;
      const active = cycle < view.definition.activeFor;
      view.active = active;
      if (active) {
        const t = cycle / view.definition.activeFor;
        view.group.position.y = -0.46 + Math.sin(t * Math.PI) * 1.05;
        view.group.rotation.x = (t - 0.5) * Math.PI * 0.72;
      } else {
        view.group.position.y = -0.62;
        view.group.rotation.x = 0;
      }
      const warningWindow =
        cycle > view.definition.period - 0.8 && !this.reducedMotion;
      view.group.visible = active || warningWindow;
      if (warningWindow) {
        view.group.position.y = -0.32;
        view.group.scale.setScalar(0.72 + Math.sin(time * 18) * 0.04);
      } else {
        view.group.scale.setScalar(1);
      }
      if (
        active &&
        !this.jumping &&
        this.phase === "playing" &&
        this.position.x === view.definition.x &&
        this.position.y === view.definition.y &&
        time > this.invulnerableUntil
      ) {
        this.audio.play("fish");
        this.hitPlayer(false);
      }
    });
  }

  private updateJump(delta: number) {
    this.jumpElapsed += delta;
    const t = THREE.MathUtils.clamp(this.jumpElapsed / this.jumpDuration, 0, 1);
    this.frog.group.position.lerpVectors(this.jumpStart, this.jumpEnd, t);
    this.frog.group.position.y += Math.sin(t * Math.PI) * 0.72;
    if (t >= 1 && this.jumpTarget) {
      const target = this.jumpTarget;
      this.jumping = false;
      this.jumpTarget = null;
      this.position = target;
      this.land();
    }
  }

  private land() {
    const tile = tileAt(this.level, this.position);
    if (!isSafeTile(tile)) {
      this.hitPlayer(true);
      return;
    }
    this.audio.play("land");
    this.spawnRipple(this.frog.group.position);
    this.cleanJumps += 1;

    if (tile?.kind === "checkpoint") {
      const isNew = positionKey(this.checkpoint) !== positionKey(this.position);
      this.checkpoint = { ...this.position };
      if (isNew) {
        this.audio.play("checkpoint");
        this.ui.announce("Kontrol noktası etkin!");
      }
    }
    if (tile?.kind === "sinking-lily") {
      this.sinkingStarts.set(positionKey(tile), this.lastTime / 1000);
      this.ui.announce("Bu yaprak batıyor, çabuk ol!");
    }
    const collectible = this.collectibleViews.get(positionKey(this.position));
    if (collectible && !collectible.collected) this.collect(collectible);

    if (isLevelComplete(tile)) {
      this.completeLevel();
      return;
    }
    const queued = this.queuedDirection;
    this.queuedDirection = null;
    if (queued) this.move(queued);
    this.updateUI();
  }

  private move(direction: Direction) {
    if (this.phase !== "playing") return;
    if (this.jumping) {
      this.queuedDirection ??= direction;
      return;
    }
    const target = movePosition(this.position, direction);
    if (!isValidTarget(this.level, target)) {
      this.ui.announce("Göletin bu tarafında yol yok.");
      return;
    }
    this.audio.play("jump");
    this.frog.face(direction);
    this.jumping = true;
    this.jumpElapsed = 0;
    this.jumpDuration = this.reducedMotion ? 0.24 : 0.34;
    this.jumpStart.copy(this.frog.group.position);
    this.jumpEnd.copy(this.worldPosition(target));
    this.jumpTarget = target;
  }

  private collect(view: CollectibleView) {
    view.collected = true;
    view.group.visible = false;
    if (view.definition.kind === "golden-fly") this.collected.goldenFlies += 1;
    else if (view.definition.kind === "firefly") this.collected.fireflies += 1;
    else this.collected.flies += 1;
    this.frog.celebrate();
    this.audio.play("collect");
    this.ui.announce(
      view.definition.kind === "golden-fly"
        ? "Altın sinek! Büyük bonus."
        : view.definition.kind === "firefly"
          ? "Ateş böceği yolu aydınlattı."
          : "Sinek yakalandı.",
    );
    this.updateUI();
  }

  private checkSinking(time: number) {
    const key = positionKey(this.position);
    const started = this.sinkingStarts.get(key);
    if (
      started !== undefined &&
      time - started > SINK_FAIL_AFTER &&
      time > this.invulnerableUntil
    ) {
      this.hitPlayer(true);
    }
  }

  private hitPlayer(water: boolean) {
    if (this.phase !== "playing") return;
    this.phase = "player-hit";
    this.queuedDirection = null;
    this.jumping = false;
    this.cleanJumps = 0;
    this.lives = loseLife(this.lives);
    if (water) {
      this.audio.play("splash");
      this.spawnSplash(this.frog.group.position);
      this.frog.group.visible = false;
    }
    this.updateUI();
    window.setTimeout(() => {
      if (this.lives <= 0) {
        this.phase = "game-over";
        this.ui.showStatus("game-over");
      } else {
        this.respawn();
      }
      this.updateUI();
    }, this.reducedMotion ? 320 : 850);
  }

  private respawn() {
    this.phase = "playing";
    this.position = { ...this.checkpoint };
    this.frog.group.position.copy(this.worldPosition(this.position));
    this.frog.group.visible = true;
    this.invulnerableUntil = this.lastTime / 1000 + 1.4;
    this.ui.announce(`Mino geri döndü. ${this.lives} can kaldı.`);
  }

  private completeLevel() {
    this.phase = this.levelIndex === LEVELS.length - 1 ? "journey-complete" : "level-complete";
    const score = this.currentScore();
    this.save.complete(
      this.level.id,
      this.levelIndex,
      score,
      Number(this.elapsed.toFixed(2)),
    );
    this.audio.play("complete");
    this.spawnCelebration();
    const detail = `${this.collectibleCount()}/${this.level.collectibles.length} ışık toplandı · ${Math.round(this.elapsed)} sn · ${score} puan`;
    window.setTimeout(() => {
      this.ui.showStatus(
        this.phase === "journey-complete" ? "journey-complete" : "complete",
        detail,
      );
    }, this.reducedMotion ? 200 : 650);
    this.updateUI();
  }

  private start() {
    this.audio.unlock();
    this.audio.play("ui");
    this.ui.showMenu(false);
    this.loadLevel(
      Math.min(this.save.data.unlockedLevel, LEVELS.length - 1),
      true,
    );
  }

  private togglePause() {
    if (this.phase === "playing") {
      this.phase = "paused";
      this.ui.showStatus("paused");
    } else if (this.phase === "paused") {
      this.phase = "playing";
      this.ui.hideStatus();
    }
    this.audio.play("ui");
    this.updateUI();
  }

  private restart() {
    this.audio.play("ui");
    this.ui.hideStatus();
    if (this.phase === "journey-complete") this.levelIndex = 0;
    this.lives = 3;
    this.loadLevel(this.levelIndex, true);
  }

  private nextLevel() {
    this.audio.play("ui");
    this.ui.hideStatus();
    this.lives = Math.min(3, this.lives + 1);
    this.loadLevel(Math.min(this.levelIndex + 1, LEVELS.length - 1), true);
  }

  private toggleMute() {
    const muted = !this.save.data.muted;
    this.save.setMuted(muted);
    this.audio.setMuted(muted);
    if (!muted) {
      this.audio.unlock();
      this.audio.play("ui");
    }
    this.updateUI();
  }

  private updateUI() {
    this.ui.update({
      phase: this.phase,
      levelIndex: this.levelIndex,
      levelName: this.level.name,
      objective: this.level.objective,
      lives: this.lives,
      flies: this.collectibleCount(),
      totalFlies: this.level.collectibles.length,
      score: this.currentScore(),
      elapsed: this.elapsed,
      muted: this.save.data.muted,
    });
  }

  private currentScore() {
    return calculateScore({
      ...this.collected,
      lives: this.lives,
      elapsedSeconds: this.elapsed,
      parTime: this.level.parTime,
      cleanJumps: this.cleanJumps,
    });
  }

  private collectibleCount() {
    return (
      this.collected.flies +
      this.collected.goldenFlies +
      this.collected.fireflies
    );
  }

  private spawnRipple(position: THREE.Vector3) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.22, 28),
      new THREE.MeshBasicMaterial({
        color: 0xc7fbf1,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(position.x, -0.26, position.z);
    this.levelRoot.add(ring);
    this.ripples.push({ mesh: ring, life: 0.75 });
  }

  private spawnSplash(position: THREE.Vector3) {
    this.spawnRipple(position);
    for (let index = 0; index < 7; index += 1) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 6, 4),
        new THREE.MeshBasicMaterial({
          color: 0xa4ebec,
          transparent: true,
          opacity: 0.85,
        }),
      );
      drop.position.copy(position);
      drop.position.y = 0;
      drop.userData.velocity = new THREE.Vector3(
        Math.cos((index / 7) * Math.PI * 2) * 0.6,
        1 + (index % 3) * 0.18,
        Math.sin((index / 7) * Math.PI * 2) * 0.6,
      );
      drop.name = "splash-drop";
      this.levelRoot.add(drop);
    }
  }

  private spawnCelebration() {
    for (let index = 0; index < 24; index += 1) {
      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.04 + (index % 3) * 0.012, 6, 4),
        new THREE.MeshBasicMaterial({
          color: [0xffd166, 0xf28cb1, 0x9cff8c][index % 3],
        }),
      );
      particle.position.copy(this.frog.group.position);
      particle.userData.velocity = new THREE.Vector3(
        Math.cos((index / 24) * Math.PI * 2) * (0.8 + (index % 4) * 0.14),
        1.3 + (index % 5) * 0.18,
        Math.sin((index / 24) * Math.PI * 2) * (0.8 + (index % 4) * 0.14),
      );
      particle.name = "splash-drop";
      this.levelRoot.add(particle);
    }
  }

  private updateRipples(delta: number) {
    for (let index = this.ripples.length - 1; index >= 0; index -= 1) {
      const ripple = this.ripples[index];
      ripple.life -= delta;
      ripple.mesh.scale.addScalar(delta * 1.35);
      const surface = ripple.mesh.material as THREE.MeshBasicMaterial;
      surface.opacity = Math.max(0, ripple.life / 0.75) * 0.55;
      if (ripple.life <= 0) {
        this.levelRoot.remove(ripple.mesh);
        ripple.mesh.geometry.dispose();
        surface.dispose();
        this.ripples.splice(index, 1);
      }
    }
    this.levelRoot.children
      .filter((child) => child.name === "splash-drop")
      .forEach((drop) => {
        const velocity = drop.userData.velocity as THREE.Vector3;
        velocity.y -= delta * 2.8;
        drop.position.addScaledVector(velocity, delta);
        drop.rotation.x += delta * 4;
        if (drop.position.y < -0.35) {
          this.levelRoot.remove(drop);
          if (drop instanceof THREE.Mesh) {
            drop.geometry.dispose();
            if (Array.isArray(drop.material)) drop.material.forEach((item) => item.dispose());
            else drop.material.dispose();
          }
        }
      });
  }

  private positionCamera(immediate = false, delta = 0.016) {
    const forwardY = Math.min(
      this.level.height - 1,
      this.position.y + this.cameraLookAhead,
    );
    const desired = new THREE.Vector3(
      this.frog.group.position.x * 0.1,
      0.2,
      -forwardY * CELL,
    );
    if (immediate) this.cameraTarget.copy(desired);
    else
      this.cameraTarget.lerp(
        desired,
        this.reducedMotion ? 1 : 1 - Math.exp(-delta * 3.4),
      );
    this.camera.position.set(
      this.cameraTarget.x + 8.6,
      this.cameraTarget.y + 9.2,
      this.cameraTarget.z + 8.8,
    );
    this.camera.lookAt(this.cameraTarget);
  }

  private resize() {
    const width = Math.max(1, this.root.clientWidth);
    const height = Math.max(1, this.root.clientHeight);
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    this.cameraLookAhead = aspect < 0.8 ? 1.55 : aspect < 1.2 ? 2.3 : 3.15;
    const viewHeight = aspect < 0.8 ? 12.4 : aspect < 1.2 ? 10.2 : 8.8;
    this.camera.top = viewHeight / 2;
    this.camera.bottom = -viewHeight / 2;
    this.camera.left = (-viewHeight * aspect) / 2;
    this.camera.right = (viewHeight * aspect) / 2;
    this.camera.updateProjectionMatrix();
  }

  private worldPosition(position: GridPosition) {
    return new THREE.Vector3(position.x * CELL, BASE_Y, -position.y * CELL);
  }

  private standardMesh(
    geometry: THREE.BufferGeometry,
    color: number,
    castShadow = true,
    emissive?: number,
  ) {
    const surface = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.72,
      metalness: 0,
      emissive: emissive ?? 0x000000,
      emissiveIntensity: emissive ? 0.65 : 0,
    });
    const result = new THREE.Mesh(geometry, surface);
    result.castShadow = castShadow;
    result.receiveShadow = true;
    return result;
  }

  private detectHighQuality() {
    if (this.save.data.quality === "high") return true;
    if (this.save.data.quality === "low") return false;
    const cores = navigator.hardwareConcurrency ?? 4;
    return cores >= 6 && window.devicePixelRatio <= 2.5;
  }

  private disposeLevel() {
    this.tileViews.clear();
    this.collectibleViews.clear();
    this.hazardViews.length = 0;
    this.ripples.length = 0;
    while (this.levelRoot.children.length > 0) {
      const child = this.levelRoot.children.pop();
      if (!child) continue;
      child.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
        if ("geometry" in object && object.geometry) object.geometry.dispose();
        const surface = object.material;
        if (Array.isArray(surface)) surface.forEach((item) => item.dispose());
        else surface.dispose();
      });
    }
  }

  private readonly handleVisibility = () => {
    if (document.hidden && this.phase === "playing") this.togglePause();
  };

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.animationFrame);
    this.input.destroy();
    this.resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", this.handleVisibility);
    this.disposeLevel();
    this.frog.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
