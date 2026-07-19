import * as THREE from "three";

function material(color: number, roughness = 0.72) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function mesh(
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  castShadow = true,
) {
  const result = new THREE.Mesh(geometry, surface);
  result.castShadow = castShadow;
  result.receiveShadow = true;
  return result;
}

export class Frog {
  readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly eyes: THREE.Mesh[] = [];
  private readonly pupils: THREE.Mesh[] = [];
  private readonly tongue: THREE.Mesh;
  private idleTime = 0;
  private blinkTime = 0;
  private celebrating = 0;

  constructor() {
    const green = material(0x84d65a);
    const dark = material(0x3f8f50);
    const cream = material(0xfff3cf);
    const black = material(0x17333a, 0.4);
    const pink = material(0xf28cb1);

    const belly = mesh(new THREE.SphereGeometry(0.42, 20, 14), green);
    belly.scale.set(1.08, 0.82, 1);
    belly.position.y = 0.42;
    this.body.add(belly);

    const tummy = mesh(new THREE.SphereGeometry(0.3, 18, 12), cream, false);
    tummy.scale.set(0.84, 0.62, 0.35);
    tummy.position.set(0, 0.39, 0.31);
    this.body.add(tummy);

    [-1, 1].forEach((side) => {
      const eye = mesh(new THREE.SphereGeometry(0.19, 18, 12), cream);
      eye.position.set(side * 0.23, 0.79, 0.12);
      this.body.add(eye);
      this.eyes.push(eye);

      const pupil = mesh(new THREE.SphereGeometry(0.085, 14, 10), black, false);
      pupil.position.set(side * 0.23, 0.81, 0.275);
      this.body.add(pupil);
      this.pupils.push(pupil);

      const thigh = mesh(new THREE.SphereGeometry(0.24, 14, 10), dark);
      thigh.scale.set(1.3, 0.58, 1.12);
      thigh.position.set(side * 0.39, 0.23, -0.08);
      thigh.rotation.z = side * 0.3;
      this.body.add(thigh);

      const foot = mesh(new THREE.SphereGeometry(0.18, 14, 10), green);
      foot.scale.set(1.25, 0.34, 1.65);
      foot.position.set(side * 0.43, 0.11, 0.18);
      this.body.add(foot);

      const arm = mesh(new THREE.CapsuleGeometry(0.07, 0.22, 5, 8), green);
      arm.position.set(side * 0.28, 0.32, 0.32);
      arm.rotation.z = side * 0.4;
      arm.rotation.x = Math.PI / 2;
      this.body.add(arm);
    });

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.015, 6, 16, Math.PI),
      black,
    );
    smile.position.set(0, 0.52, 0.4);
    smile.rotation.z = Math.PI;
    this.body.add(smile);

    this.tongue = mesh(new THREE.CapsuleGeometry(0.025, 0.28, 4, 8), pink, false);
    this.tongue.rotation.x = Math.PI / 2;
    this.tongue.position.set(0, 0.49, 0.48);
    this.tongue.scale.y = 0.01;
    this.body.add(this.tongue);

    this.group.add(this.body);
    this.group.scale.setScalar(0.92);
    this.group.traverse((child) => {
      if (child instanceof THREE.Mesh) child.frustumCulled = false;
    });
  }

  update(delta: number, elapsed: number, jumping: boolean, jumpT: number) {
    this.idleTime += delta;
    this.blinkTime += delta;

    if (jumping) {
      const squash = Math.sin(jumpT * Math.PI);
      this.body.scale.set(
        1 - squash * 0.12,
        1 + squash * 0.23,
        1 - squash * 0.12,
      );
      this.body.rotation.x = Math.sin(jumpT * Math.PI) * -0.1;
    } else {
      const breath = Math.sin(elapsed * 2.3) * 0.018;
      this.body.scale.set(1 - breath * 0.4, 1 + breath, 1 - breath * 0.4);
      this.body.position.y = Math.sin(elapsed * 1.6) * 0.012;
      this.body.rotation.y = Math.sin(this.idleTime * 0.48) * 0.035;
    }

    const blink = this.blinkTime % 4.4;
    const eyeScale = blink > 4.18 ? Math.max(0.1, Math.abs(blink - 4.28) * 10) : 1;
    this.eyes.forEach((eye) => {
      eye.scale.y = eyeScale;
    });
    this.pupils.forEach((pupil, index) => {
      pupil.scale.y = eyeScale;
      pupil.position.x =
        (index === 0 ? -0.23 : 0.23) + Math.sin(elapsed * 0.52) * 0.015;
    });

    if (this.celebrating > 0) {
      this.celebrating = Math.max(0, this.celebrating - delta);
      const progress = 1 - this.celebrating / 0.55;
      this.tongue.scale.y = Math.sin(progress * Math.PI);
      this.body.rotation.z = Math.sin(progress * Math.PI * 2) * 0.12;
    } else {
      this.tongue.scale.y = 0.01;
      this.body.rotation.z *= 0.82;
    }
  }

  celebrate() {
    this.celebrating = 0.55;
  }

  face(direction: "up" | "down" | "left" | "right") {
    this.group.rotation.y =
      direction === "up"
        ? Math.PI
        : direction === "down"
          ? 0
          : direction === "left"
            ? -Math.PI / 2
            : Math.PI / 2;
  }

  dispose() {
    this.group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((item) => item.dispose());
      else child.material.dispose();
    });
  }
}
