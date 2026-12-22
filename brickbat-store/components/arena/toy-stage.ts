import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Euler,
  Float32BufferAttribute,
  InstancedMesh,
  LessDepth,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  Vector4,
  VSMShadowMap,
  WebGLRenderer,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COURSE, type Wall } from "@/lib/bricks";
import type { Palette } from "@/lib/games";
import {
  BALL_RADIUS,
  BAT_HEIGHT,
  BAT_WIDTH,
  MAX_BALLS,
  seeded,
  type ArenaSize,
  type Round,
  type RoundEvent,
} from "@/lib/round";
import { ease, lerp, lerpRect, type Rect, type Stage, type View } from "./stage";

const BRICK_HEIGHT = 1.45;
const MORTAR = 0.11;
const MAX_BRICKS = 280;
const TRAIL = 14;
const RAIL = 0.9;
const RAIL_HEIGHT = 1.3;
const REST_TILT = 0.6;
const GRAVITY = 52;

/**
 * A toy brick: rounded edges and the shallow dip real bricks have on top.
 * Built by sweeping one profile round a rounded rectangle.
 */
function brickGeometry(units: number): BufferGeometry {
  const halfWidth = (units - MORTAR) / 2;
  const halfDepth = (COURSE - MORTAR) / 2;
  const edge = 0.13;
  const corner = 0.17;
  const rim = units > 1 ? 0.33 : 0.25;
  const dip = 0.2;
  const top = BRICK_HEIGHT / 2;

  const profile: Array<[inset: number, y: number]> = [
    [0, -top],
    [0, top - edge - 0.06],
  ];
  for (let i = 0; i <= 4; i++) {
    const angle = (i / 4) * (Math.PI / 2);
    profile.push([edge * (1 - Math.cos(angle)), top - edge + edge * Math.sin(angle)]);
  }
  profile.push(
    [edge + 0.03, top],
    [rim - 0.04, top],
    [rim, top - 0.008],
    [rim + 0.03, top - 0.04],
    [rim + 0.08, top - dip + 0.03],
    [rim + 0.115, top - dip + 0.004],
    [rim + 0.15, top - dip],
  );

  const perCorner = 4;
  const around = (perCorner + 1) * 4;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [inset, y] of profile) {
    const a = halfWidth - inset;
    const b = halfDepth - inset;
    const r = Math.max(0.02, corner - inset);
    for (let c = 0; c < 4; c++) {
      const cx = (c === 0 || c === 3 ? 1 : -1) * (a - r);
      const cz = (c < 2 ? 1 : -1) * (b - r);
      for (let i = 0; i <= perCorner; i++) {
        const angle = (c + i / perCorner) * (Math.PI / 2);
        positions.push(cx + Math.cos(angle) * r, y, cz + Math.sin(angle) * r);
      }
    }
  }
  for (let ring = 0; ring < profile.length - 1; ring++) {
    for (let i = 0; i < around; i++) {
      const next = (i + 1) % around;
      const a = ring * around + i;
      const b = (ring + 1) * around + i;
      const c = ring * around + next;
      const d = (ring + 1) * around + next;
      indices.push(a, b, c, b, d, c);
    }
  }
  const last = (profile.length - 1) * around;
  positions.push(0, top - dip, 0);
  const middle = positions.length / 3 - 1;
  for (let i = 0; i < around; i++) indices.push(last + i, middle, last + ((i + 1) % around));

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ballTexture(base: string, stripe: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.fillStyle = base;
  context.fillRect(0, 0, 256, 128);
  context.fillStyle = stripe;
  context.fillRect(0, 50, 256, 28);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

type Piece = {
  mesh: InstancedMesh;
  slot: number;
  home: Vector3;
  scale: number;
  at: Vector3;
  turn: Quaternion;
  velocity: Vector3;
  spin: Vector3;
  state: "home" | "waiting" | "dropping" | "flying" | "gone";
  clock: number;
  lift: number;
};

type Bounds = { left: number; right: number; back: number; front: number; height: number };

const matrix = new Matrix4();
const scaleVector = new Vector3();
const turnStep = new Quaternion();
const euler = new Euler();
const clip = new Vector4();

export class ToyStage implements Stage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(24, 1, 30, 260);
  private environment: Texture;
  private light = new DirectionalLight(0xffffff, 2.45);
  private wide: InstancedMesh;
  private narrow: InstancedMesh;
  private footprint: InstancedMesh;
  private trail: InstancedMesh;
  private floor: Mesh;
  private rails: Mesh[] = [];
  private bat: Mesh;
  private balls: Mesh[] = [];
  private trails: Array<Array<{ x: number; z: number }>> = [];
  private pieces: Piece[] = [];
  private random = seeded(48);
  private arena: ArenaSize = { width: 46, height: 30, wallTop: 3 };
  private wallBounds: Bounds = { left: 0, right: 1, back: 0, front: 1, height: BRICK_HEIGHT };
  private from: { view: View; field: number } | null = null;
  private view: View = { fit: "wall", rect: { x: 0, y: 0, width: 1, height: 1 } };
  private viewClock = 1;
  private viewSeconds = 0;
  private field = 0;
  private width = 1;
  private height = 1;
  private pointer: { x: number; z: number } | null = null;
  private jolt = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private palette: Palette,
    private still: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = VSMShadowMap;

    const pmrem = new PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = 0.5;

    this.light.castShadow = true;
    this.light.shadow.mapSize.set(2048, 2048);
    this.light.shadow.radius = 2.6;
    this.light.shadow.blurSamples = 10;
    this.light.shadow.bias = -0.0005;
    this.scene.add(this.light, this.light.target);

    const plastic = new MeshPhysicalMaterial({
      roughness: 0.46,
      clearcoat: 0.22,
      clearcoatRoughness: 0.34,
    });
    this.wide = new InstancedMesh(brickGeometry(2), plastic, MAX_BRICKS);
    this.narrow = new InstancedMesh(brickGeometry(1), plastic, MAX_BRICKS);
    for (const mesh of [this.wide, this.narrow]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.scene.add(mesh);
    }

    const shade = palette.scheme === "dark" ? "#000000" : palette.ink;
    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.footprint = new InstancedMesh(
      plane,
      new MeshBasicMaterial({ color: shade, transparent: true, opacity: palette.scheme === "dark" ? 0.34 : 0.1, depthWrite: false }),
      MAX_BRICKS * 2,
    );
    this.footprint.frustumCulled = false;
    this.footprint.renderOrder = -2;
    this.scene.add(this.footprint);

    this.floor = new Mesh(
      plane,
      new ShadowMaterial({ color: shade, opacity: palette.scheme === "dark" ? 0.5 : 0.3, depthWrite: false }),
    );
    this.floor.scale.set(160, 1, 160);
    this.floor.receiveShadow = true;
    this.floor.renderOrder = -1;
    this.scene.add(this.floor);

    this.trail = new InstancedMesh(
      new CircleGeometry(BALL_RADIUS * 0.86, 20).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: palette.ball, transparent: true, opacity: 0.4, depthFunc: LessDepth }),
      TRAIL * MAX_BALLS,
    );
    this.trail.frustumCulled = false;
    this.trail.count = 0;
    this.scene.add(this.trail);

    this.bat = new Mesh(
      new RoundedBoxGeometry(BAT_WIDTH, 1.35, BAT_HEIGHT + 0.15, 5, 0.5),
      new MeshPhysicalMaterial({ color: palette.bat, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    );
    this.bat.castShadow = true;
    this.bat.visible = false;
    this.scene.add(this.bat);

    const railMaterial = new MeshPhysicalMaterial({
      color: new Color(palette.ground).lerp(new Color("#ffffff"), palette.scheme === "dark" ? 0.12 : 0.35),
      roughness: 0.5,
      clearcoat: 0.2,
    });
    for (let i = 0; i < 3; i++) {
      const rail = new Mesh(new BufferGeometry(), railMaterial);
      rail.castShadow = true;
      rail.receiveShadow = true;
      rail.visible = false;
      this.rails.push(rail);
      this.scene.add(rail);
    }

    const skin = ballTexture(palette.ball, palette.stripe);
    const ballMaterial = new MeshPhysicalMaterial({ map: skin, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    const ballShape = new SphereGeometry(BALL_RADIUS, 32, 24);
    for (let i = 0; i < MAX_BALLS; i++) {
      const ball = new Mesh(ballShape, ballMaterial);
      ball.castShadow = true;
      ball.visible = false;
      ball.quaternion.setFromEuler(euler.set(0.5, 0, 0.7));
      this.balls.push(ball);
      this.trails.push([]);
      this.scene.add(ball);
    }
  }

  /** Lowers the cost of a frame. Returns false when there is nothing left to give up. */
  simplify(): boolean {
    const { shadow } = this.light;
    if (shadow.mapSize.x > 1024) {
      shadow.mapSize.set(1024, 1024);
      shadow.map?.dispose();
      shadow.map = null;
      return true;
    }
    if (this.light.castShadow) {
      this.light.castShadow = false;
      return true;
    }
    return false;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
  }

  setView(view: View, seconds = 0): void {
    if (seconds > 0 && !this.still) {
      this.from = { view: this.currentView(), field: this.field };
      this.viewClock = 0;
      this.viewSeconds = seconds;
    } else {
      this.from = null;
      this.viewClock = 1;
    }
    this.view = view;
  }

  setWall(wall: Wall, arena: ArenaSize, entrance: "placed" | "dropped" = "placed"): void {
    this.arena = arena;
    const { width, height } = arena;
    const left = -wall.width / 2;
    this.wallBounds = {
      left,
      right: left + wall.width,
      back: arena.wallTop,
      front: arena.wallTop + wall.height,
      height: BRICK_HEIGHT,
    };

    const base = new Color(this.palette.brick);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    const tint = new Color();
    const slots = new Map<InstancedMesh, number>([
      [this.wide, 0],
      [this.narrow, 0],
    ]);

    this.pieces = wall.bricks.map((brick, index) => {
      const mesh = brick.w / brick.scale > 1.5 ? this.wide : this.narrow;
      const slot = slots.get(mesh)!;
      slots.set(mesh, slot + 1);
      const mix = this.random();
      tint.setHSL(hsl.h + (this.random() - 0.5) * 0.008, hsl.s, hsl.l * (0.86 + mix * 0.18));
      mesh.setColorAt(slot, tint);

      const x = left + brick.x + brick.w / 2;
      const z = arena.wallTop + brick.y + brick.h / 2;
      this.footprint.setMatrixAt(
        index,
        matrix.compose(scaleVector.set(x, 0.004, z), turnStep.identity(), new Vector3(brick.w, 1, brick.h)),
      );

      const home = new Vector3(x, (BRICK_HEIGHT / 2) * brick.scale, z);
      const drop = entrance === "dropped" && !this.still;
      return {
        mesh,
        slot,
        home,
        scale: brick.scale,
        at: drop ? new Vector3(x + (this.random() - 0.5) * 3, 17 + this.random() * 9, z - 3 + this.random() * 6) : home.clone(),
        turn: drop
          ? new Quaternion().setFromEuler(euler.set(this.random() * 5, this.random() * 5, this.random() * 5))
          : new Quaternion(),
        velocity: new Vector3(),
        spin: new Vector3(),
        state: drop ? "waiting" : "home",
        clock: drop ? (brick.x / wall.width) * 0.5 + this.random() * 0.16 : 0,
        lift: 0,
      } satisfies Piece;
    });

    this.wide.count = slots.get(this.wide)!;
    this.narrow.count = slots.get(this.narrow)!;
    this.footprint.count = wall.bricks.length;
    this.footprint.instanceMatrix.needsUpdate = true;
    for (const mesh of [this.wide, this.narrow]) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    for (const piece of this.pieces) this.place(piece, 1);
    this.pushMatrices();

    const [leftRail, rightRail, topRail] = this.rails as [Mesh, Mesh, Mesh];
    for (const rail of this.rails) rail.geometry.dispose();
    leftRail.geometry = new RoundedBoxGeometry(RAIL, RAIL_HEIGHT, height + 1, 4, 0.36);
    rightRail.geometry = leftRail.geometry;
    topRail.geometry = new RoundedBoxGeometry(width + RAIL * 2, RAIL_HEIGHT, RAIL, 4, 0.36);
    leftRail.position.set(-width / 2 - RAIL / 2, 0, height / 2 - 0.3);
    rightRail.position.set(width / 2 + RAIL / 2, 0, height / 2 - 0.3);
    topRail.position.set(0, 0, -RAIL / 2);

    const reach = Math.max(width, height) / 2 + 5;
    const shadow = this.light.shadow.camera;
    shadow.left = -reach;
    shadow.right = reach;
    shadow.top = reach;
    shadow.bottom = -reach;
    shadow.near = 5;
    shadow.far = 120;
    shadow.updateProjectionMatrix();
    this.light.target.position.set(0, 0, height / 2);
    this.light.position.set(-17, 34, height / 2 - 21);
  }

  scatter(): void {
    for (const piece of this.pieces) {
      if (piece.state !== "home") continue;
      this.launchPiece(piece, (this.random() - 0.5) * 30, (this.random() - 0.3) * 26);
    }
  }

  handle(events: RoundEvent[]): void {
    for (const event of events) {
      if (event.type === "break") {
        const piece = this.pieces[event.brick];
        if (piece) this.launchPiece(piece, event.vx * 0.42, event.vy * 0.42);
        this.jolt = Math.min(1, this.jolt + 0.3);
      } else if (event.type === "lost") {
        for (const trail of this.trails) trail.length = 0;
      }
    }
  }

  private launchPiece(piece: Piece, x: number, z: number): void {
    if (this.still) {
      piece.state = "gone";
      this.place(piece, 0);
      return;
    }
    piece.state = "flying";
    piece.clock = 0;
    piece.velocity.set(x + (this.random() - 0.5) * 11, 11 + this.random() * 12, z + (this.random() - 0.5) * 9);
    piece.spin.set((this.random() - 0.5) * 20, (this.random() - 0.5) * 14, (this.random() - 0.5) * 20);
  }

  hover(x: number, y: number): void {
    const point = this.toFloor(x, y, BRICK_HEIGHT);
    this.pointer = { x: point.x, z: point.z };
  }

  leave(): void {
    this.pointer = null;
  }

  toArenaX(x: number): number {
    const z = this.arena.height - 2.4;
    const a = this.project(0, 0.6, z);
    const b = this.project(10, 0.6, z);
    return ((x - a.x) / (b.x - a.x)) * 10 + this.arena.width / 2;
  }

  frame(round: Round | null, seconds: number): boolean {
    let moving = this.viewClock < 1;
    if (moving) this.viewClock = Math.min(1, this.viewClock + seconds / this.viewSeconds);

    const fieldTarget = this.view.fit === "arena" ? 1 : 0;
    this.field = this.from ? lerp(this.from.field, fieldTarget, ease(this.viewClock)) : fieldTarget;

    for (const piece of this.pieces) moving = this.movePiece(piece, seconds) || moving;
    this.pushMatrices();

    for (const rail of this.rails) {
      rail.visible = this.field > 0.02;
      rail.scale.y = Math.max(0.01, this.field);
      rail.position.y = (RAIL_HEIGHT * rail.scale.y) / 2;
    }
    this.drawRound(round, seconds);
    this.jolt = Math.max(0, this.jolt - seconds * 5);
    this.aim();
    this.renderer.render(this.scene, this.camera);
    return moving || round !== null;
  }

  dispose(): void {
    this.scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material instanceof MeshPhysicalMaterial) material.map?.dispose();
        material.dispose();
      }
      if (object instanceof InstancedMesh) object.dispose();
    });
    this.environment.dispose();
    this.renderer.dispose();
  }

  private movePiece(piece: Piece, seconds: number): boolean {
    switch (piece.state) {
      case "gone":
        return false;
      case "home": {
        let wanted = 0;
        if (this.pointer && this.field < 0.1) {
          const distance = Math.hypot(piece.home.x - this.pointer.x, piece.home.z - this.pointer.z);
          wanted = Math.max(0, 1 - distance / 3.4) ** 2 * 0.9;
        }
        if (Math.abs(wanted - piece.lift) < 0.002 && piece.lift < 0.002) {
          if (piece.lift !== 0) {
            piece.lift = 0;
            piece.at.y = piece.home.y;
            this.place(piece, 1);
          }
          return false;
        }
        piece.lift += (wanted - piece.lift) * Math.min(1, seconds * 14);
        piece.at.y = piece.home.y + piece.lift;
        this.place(piece, 1);
        return true;
      }
      case "waiting":
        piece.clock -= seconds;
        if (piece.clock <= 0) {
          piece.state = "dropping";
          piece.clock = 0;
          piece.velocity.copy(piece.at);
          piece.spin.set(piece.turn.x, piece.turn.y, piece.turn.z);
        }
        return true;
      case "dropping": {
        piece.clock = Math.min(1, piece.clock + seconds / 0.52);
        const t = piece.clock;
        const fall = t < 0.72 ? (t / 0.72) ** 2 : 1 - 0.05 * Math.sin(((t - 0.72) / 0.28) * Math.PI);
        const drift = Math.min(1, t / 0.72);
        piece.at.set(
          lerp(piece.velocity.x, piece.home.x, ease(drift)),
          lerp(piece.velocity.y, piece.home.y, fall),
          lerp(piece.velocity.z, piece.home.z, ease(drift)),
        );
        piece.turn.slerp(turnStep.identity(), Math.min(1, seconds * 9 + drift * 0.16));
        if (t >= 1) {
          piece.state = "home";
          piece.at.copy(piece.home);
          piece.turn.identity();
          piece.lift = 0;
        }
        this.place(piece, 1);
        return true;
      }
      case "flying": {
        piece.clock += seconds;
        piece.velocity.y -= GRAVITY * seconds;
        piece.at.addScaledVector(piece.velocity, seconds);
        const rest = 0.6 * piece.scale;
        if (piece.at.y < rest) {
          piece.at.y = rest;
          piece.velocity.set(piece.velocity.x * 0.62, Math.abs(piece.velocity.y) * 0.36, piece.velocity.z * 0.62);
          piece.spin.multiplyScalar(0.55);
        }
        turnStep.setFromEuler(euler.set(piece.spin.x * seconds, piece.spin.y * seconds, piece.spin.z * seconds));
        piece.turn.premultiply(turnStep);
        const left = 1 - Math.max(0, piece.clock - 0.75) / 0.28;
        if (left <= 0) piece.state = "gone";
        this.place(piece, Math.max(0, left));
        return true;
      }
    }
  }

  private place(piece: Piece, size: number): void {
    const scale = piece.scale * size;
    piece.mesh.setMatrixAt(piece.slot, matrix.compose(piece.at, piece.turn, scaleVector.set(scale, scale, scale)));
  }

  private pushMatrices(): void {
    this.wide.instanceMatrix.needsUpdate = true;
    this.narrow.instanceMatrix.needsUpdate = true;
  }

  private drawRound(round: Round | null, seconds: number): void {
    this.bat.visible = round !== null && this.field > 0.05;
    if (!round) {
      for (const ball of this.balls) ball.visible = false;
      this.trail.count = 0;
      return;
    }
    const half = this.arena.width / 2;
    this.bat.position.set(round.bat.x - half, 0.68, round.bat.y + BAT_HEIGHT / 2 + (1 - this.field) * 8);

    let discs = 0;
    this.balls.forEach((mesh, index) => {
      const ball = round.balls[index];
      const trail = this.trails[index]!;
      mesh.visible = ball !== undefined && this.field > 0.05;
      if (!ball) {
        trail.length = 0;
        return;
      }
      const x = ball.x - half;
      const z = ball.y + (1 - this.field) * 8;
      mesh.position.set(x, BALL_RADIUS, z);
      if (ball.held > 0) {
        trail.length = 0;
        return;
      }
      turnStep.setFromEuler(euler.set((ball.vy / BALL_RADIUS) * 0.3 * seconds, 0, (-ball.vx / BALL_RADIUS) * 0.3 * seconds));
      mesh.quaternion.premultiply(turnStep);
      if (this.still) return;
      trail.unshift({ x, z });
      if (trail.length > TRAIL) trail.length = TRAIL;
      trail.forEach((point, step) => {
        if (step === 0) return;
        const size = 1 - step / TRAIL;
        this.trail.setMatrixAt(
          discs++,
          matrix.compose(scaleVector.set(point.x, 0.02, point.z), turnStep.identity(), new Vector3(size, 1, size)),
        );
      });
    });
    this.trail.count = discs;
    this.trail.instanceMatrix.needsUpdate = true;
  }

  private boundsOf(fit: View["fit"]): Bounds {
    if (fit === "wall") return this.wallBounds;
    const half = this.arena.width / 2 + 0.9;
    return { left: -half, right: half, back: -0.9, front: this.arena.height + 0.2, height: 1.3 };
  }

  private currentView(): View {
    if (!this.from) return this.view;
    return { fit: this.view.fit, rect: lerpRect(this.from.view.rect, this.view.rect, ease(this.viewClock)) };
  }

  /**
   * Points the camera at the target and then scales the finished picture so the
   * target sits exactly inside its rectangle. Because only the picture is scaled,
   * the still image and the live wall line up at every window size.
   */
  private aim(): void {
    const t = this.from ? ease(this.viewClock) : 1;
    const to = this.boundsOf(this.view.fit);
    const start = this.from ? this.boundsOf(this.from.view.fit) : to;
    const bounds: Bounds = {
      left: lerp(start.left, to.left, t),
      right: lerp(start.right, to.right, t),
      back: lerp(start.back, to.back, t),
      front: lerp(start.front, to.front, t),
      height: lerp(start.height, to.height, t),
    };
    // The tall field of a phone is seen from higher up, so the far bricks stay big.
    const tall = this.arena.height > this.arena.width;
    const tiltFor = (fit: View["fit"]) => (fit === "wall" ? REST_TILT : tall ? 0.22 : 0.36);
    const tilt = lerp(tiltFor(this.from?.view.fit ?? this.view.fit), tiltFor(this.view.fit), t);
    const rect: Rect = this.from ? lerpRect(this.from.view.rect, this.view.rect, t) : this.view.rect;

    const centre = new Vector3((bounds.left + bounds.right) / 2, 0, (bounds.back + bounds.front) / 2);
    const distance = tall ? lerp(96, 150, this.field) : 96;
    this.camera.position.set(centre.x, Math.cos(tilt) * distance, centre.z + Math.sin(tilt) * distance);
    this.camera.lookAt(centre);
    this.camera.updateMatrixWorld();
    this.camera.aspect = 1;
    this.camera.updateProjectionMatrix();

    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const x of [bounds.left, bounds.right]) {
      for (const y of [0, bounds.height]) {
        for (const z of [bounds.back, bounds.front]) {
          clip.set(x, y, z, 1).applyMatrix4(this.camera.matrixWorldInverse).applyMatrix4(this.camera.projectionMatrix);
          minU = Math.min(minU, clip.x / clip.w);
          maxU = Math.max(maxU, clip.x / clip.w);
          minV = Math.min(minV, clip.y / clip.w);
          maxV = Math.max(maxV, clip.y / clip.w);
        }
      }
    }
    const scale = Math.min(rect.width / (maxU - minU), rect.height / (maxV - minV));
    const shake = this.still ? 0 : Math.sin(performance.now() * 0.09) * this.jolt * 1.6;
    const middleX = rect.x + rect.width / 2 - (scale * (minU + maxU)) / 2;
    const middleY = rect.y + rect.height / 2 + (scale * (minV + maxV)) / 2 + shake;
    const fit = matrix.set(
      (2 * scale) / this.width, 0, 0, (2 * middleX) / this.width - 1,
      0, (2 * scale) / this.height, 0, 1 - (2 * middleY) / this.height,
      0, 0, 1, 0,
      0, 0, 0, 1,
    );
    this.camera.projectionMatrix.premultiply(fit);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }

  private project(x: number, y: number, z: number): { x: number; y: number } {
    clip.set(x, y, z, 1).applyMatrix4(this.camera.matrixWorldInverse).applyMatrix4(this.camera.projectionMatrix);
    return { x: ((clip.x / clip.w + 1) / 2) * this.width, y: ((1 - clip.y / clip.w) / 2) * this.height };
  }

  private toFloor(x: number, y: number, height: number): Vector3 {
    const point = new Vector3((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(this.camera);
    const direction = point.sub(this.camera.position);
    const distance = (height - this.camera.position.y) / direction.y;
    return this.camera.position.clone().addScaledVector(direction, distance);
  }
}
