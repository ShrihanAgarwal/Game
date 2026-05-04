
export type Vector2D = { x: number; y: number };

export enum WeaponType {
  FISTS = 'FISTS',
  DASH_SWORD = 'DASH_SWORD',
  GREATSWORD = 'GREATSWORD',
  STORM_STAFF = 'STORM_STAFF',
  HAMMER = 'HAMMER',
  BOW = 'BOW' // Adding a 5th one
}

export type Stats = {
  health: number;
  maxHealth: number;
  damage: number;
  attackSpeed: number;
  luck: number;
  [key: string]: number;
};

export type PlayerData = {
  id: number;
  pos: Vector2D;
  vel: Vector2D;
  health: number;
  maxHealth: number;
  weapon: WeaponType;
  isKnocked: boolean;
  reviveProgress: number;
  lastAttackTime: number;
  energy: number;
};

export enum EnemyType {
  BASIC = 'BASIC',
  SHOOTER = 'SHOOTER',
  STOMPER = 'STOMPER',
  BOSS_DASHER = 'BOSS_DASHER',
  BOSS_TELEPORTER = 'BOSS_TELEPORTER',
  BOSS_PROJECTILE = 'BOSS_PROJECTILE'
}

export type EnemyData = {
  id: string;
  type: EnemyType;
  pos: Vector2D;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  lastAttackTime: number;
  cooldown: number;
  flash: number;
  state?: any;
};

export type VFX = {
  id: string;
  type: 'circle' | 'line';
  pos: Vector2D;
  target?: Vector2D;
  radius?: number;
  color: string;
  life: number;
  maxLife: number;
};

export type GameState = {
  players: PlayerData[];
  enemies: EnemyData[];
  projectiles: Projectile[];
  vfx: VFX[];
  wave: number;
  gold: number;
  energy: number;
  maxEnergy: number;
  enemiesKilled: number;
  bossesKilled: number;
  isGameOver: boolean;
  shopOpen: boolean;
  stats: Stats;
};

export type Projectile = {
  id: string;
  pos: Vector2D;
  vel: Vector2D;
  damage: number;
  fromPlayer: boolean;
  radius: number;
  life: number;
};
