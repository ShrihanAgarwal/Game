
import { EnemyType, GameState, PlayerData, Vector2D, WeaponType, EnemyData } from './types';

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 800;
export const PLAYER_RADIUS = 20;
export const CHAIN_LENGTH = 150;
export const REVIVE_RANGE = 40;
export const REVIVE_TIME = 180; // frames at 60fps

export const WEAPON_DATA: Record<WeaponType, any> = {
  [WeaponType.FISTS]: { damage: 1, range: 40, cooldown: 30, specialCost: 0 },
  [WeaponType.DASH_SWORD]: { damage: 2, range: 60, cooldown: 25, specialCost: 30, price: 100 },
  [WeaponType.GREATSWORD]: { damage: 4, range: 100, cooldown: 50, specialCost: 40, price: 200 },
  [WeaponType.STORM_STAFF]: { damage: 1.5, range: 150, cooldown: 40, specialCost: 50, price: 300 },
  [WeaponType.HAMMER]: { damage: 5, range: 80, cooldown: 60, specialCost: 45, price: 250 },
  [WeaponType.BOW]: { damage: 2, range: 300, cooldown: 35, specialCost: 20, price: 150 }
};

export class GameEngine {
  state: GameState;
  keys: Set<string> = new Set();
  
  constructor() {
    this.state = this.getInitialState();
    this.spawnEnemies();
  }

  getInitialState(): GameState {
    return {
      players: [
        {
          id: 0,
          pos: { x: CANVAS_WIDTH / 2 - 50, y: CANVAS_HEIGHT / 2 },
          vel: { x: 0, y: 0 },
          health: 100,
          maxHealth: 100,
          weapon: WeaponType.FISTS,
          isKnocked: false,
          reviveProgress: 0,
          lastAttackTime: 0,
          energy: 100
        },
        {
          id: 1,
          pos: { x: CANVAS_WIDTH / 2 + 50, y: CANVAS_HEIGHT / 2 },
          vel: { x: 0, y: 0 },
          health: 100,
          maxHealth: 100,
          weapon: WeaponType.FISTS,
          isKnocked: false,
          reviveProgress: 0,
          lastAttackTime: 0,
          energy: 100
        }
      ],
      enemies: [],
      projectiles: [],
      vfx: [],
      wave: 1,
      gold: 0,
      energy: 100,
      maxEnergy: 100,
      enemiesKilled: 0,
      bossesKilled: 0,
      isGameOver: false,
      shopOpen: false,
      stats: {
        health: 100,
        maxHealth: 100,
        damage: 1,
        attackSpeed: 1,
        luck: 1
      }
    };
  }

  update() {
    if (this.state.isGameOver || this.state.shopOpen) return;

    this.updatePlayers();
    this.updateEnemies();
    this.updateProjectiles();
    this.updateVFX();
    this.checkCollisions();
    this.checkWaveStatus();
    
    // Regenerate energy slowly
    this.state.energy = Math.min(this.state.maxEnergy, this.state.energy + 0.1);
  }

  updateVFX() {
    this.state.vfx = this.state.vfx.filter(v => {
      v.life--;
      return v.life > 0;
    });
  }

  addVFX(v: any) {
    this.state.vfx.push({
      id: Math.random().toString(),
      ...v
    });
  }

  updatePlayers() {
    const p1 = this.state.players[0];
    const p2 = this.state.players[1];

    // Movement P1 (WASD)
    if (!p1.isKnocked) {
      const move1 = { x: 0, y: 0 };
      if (this.keys.has('w')) move1.y -= 1;
      if (this.keys.has('s')) move1.y += 1;
      if (this.keys.has('a')) move1.x -= 1;
      if (this.keys.has('d')) move1.x += 1;
      this.applyMovement(p1, move1);
    }

    // Movement P2 (Arrows)
    if (!p2.isKnocked) {
      const move2 = { x: 0, y: 0 };
      if (this.keys.has('ArrowUp')) move2.y -= 1;
      if (this.keys.has('ArrowDown')) move2.y += 1;
      if (this.keys.has('ArrowLeft')) move2.x -= 1;
      if (this.keys.has('ArrowRight')) move2.x += 1;
      this.applyMovement(p2, move2);
    }

    // Chain Physics
    const dx = p2.pos.x - p1.pos.x;
    const dy = p2.pos.y - p1.pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > CHAIN_LENGTH) {
      const force = (dist - CHAIN_LENGTH) * 0.1;
      const nx = dx / dist;
      const ny = dy / dist;

      if (!p1.isKnocked && !p2.isKnocked) {
        p1.pos.x += nx * force;
        p1.pos.y += ny * force;
        p2.pos.x -= nx * force;
        p2.pos.y -= ny * force;
      } else if (p1.isKnocked) {
        // P1 is anchor
        p2.pos.x -= nx * (dist - CHAIN_LENGTH);
        p2.pos.y -= ny * (dist - CHAIN_LENGTH);
      } else if (p2.isKnocked) {
        // P2 is anchor
        p1.pos.x += nx * (dist - CHAIN_LENGTH);
        p1.pos.y += ny * (dist - CHAIN_LENGTH);
      }
    }

    // Boundaries
    this.state.players.forEach(p => {
      p.pos.x = Math.max(PLAYER_RADIUS, Math.min(CANVAS_WIDTH - PLAYER_RADIUS, p.pos.x));
      p.pos.y = Math.max(PLAYER_RADIUS, Math.min(CANVAS_HEIGHT - PLAYER_RADIUS, p.pos.y));
    });

    // Reviving
    if (p1.isKnocked && !p2.isKnocked) {
      if (dist < REVIVE_RANGE) {
        p1.reviveProgress++;
        if (p1.reviveProgress >= REVIVE_TIME) {
          p1.isKnocked = false;
          p1.health = p1.maxHealth * 0.3;
          p1.reviveProgress = 0;
        }
      } else {
        p1.reviveProgress = Math.max(0, p1.reviveProgress - 1);
      }
    }
    if (p2.isKnocked && !p1.isKnocked) {
      if (dist < REVIVE_RANGE) {
        p2.reviveProgress++;
        if (p2.reviveProgress >= REVIVE_TIME) {
          p2.isKnocked = false;
          p2.health = p2.maxHealth * 0.3;
          p2.reviveProgress = 0;
        }
      } else {
        p2.reviveProgress = Math.max(0, p2.reviveProgress - 1);
      }
    }

    // Check Game Over
    if (p1.isKnocked && p2.isKnocked) {
      this.state.isGameOver = true;
    }
  }

  applyMovement(player: PlayerData, move: Vector2D) {
    const speed = 4 * this.state.stats.attackSpeed; // Simple scaling
    if (move.x !== 0 || move.y !== 0) {
      const mag = Math.sqrt(move.x * move.x + move.y * move.y);
      player.pos.x += (move.x / mag) * speed;
      player.pos.y += (move.y / mag) * speed;
    }
  }

  updateEnemies() {
    this.state.enemies.forEach(enemy => {
      // Find closest player
      const p1 = this.state.players[0];
      const p2 = this.state.players[1];
      
      let target = p1;
      if (p1.isKnocked && !p2.isKnocked) target = p2;
      else if (!p1.isKnocked && p2.isKnocked) target = p1;
      else {
        const d1 = Math.pow(enemy.pos.x - p1.pos.x, 2) + Math.pow(enemy.pos.y - p1.pos.y, 2);
        const d2 = Math.pow(enemy.pos.x - p2.pos.x, 2) + Math.pow(enemy.pos.y - p2.pos.y, 2);
        target = d1 < d2 ? p1 : p2;
      }

      const dx = target.pos.x - enemy.pos.x;
      const dy = target.pos.y - enemy.pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // AI behaviors
      if (enemy.type === EnemyType.BASIC) {
        if (dist > 5) {
          enemy.pos.x += (dx / dist) * enemy.speed;
          enemy.pos.y += (dy / dist) * enemy.speed;
        }
      } else if (enemy.type === EnemyType.SHOOTER) {
        if (dist > 250) {
          enemy.pos.x += (dx / dist) * enemy.speed;
          enemy.pos.y += (dy / dist) * enemy.speed;
        } else if (dist < 150) {
          enemy.pos.x -= (dx / dist) * enemy.speed;
          enemy.pos.y -= (dy / dist) * enemy.speed;
        }
        
        if (enemy.cooldown <= 0) {
          this.shootProjectile(enemy.pos, target.pos, enemy.damage, false);
          enemy.cooldown = 120;
        }
      } else if (enemy.type === EnemyType.STOMPER) {
        if (dist > 100) {
          enemy.pos.x += (dx / dist) * enemy.speed;
          enemy.pos.y += (dy / dist) * enemy.speed;
        } else if (enemy.cooldown <= 0) {
          this.triggerStomp(enemy.pos, 100, enemy.damage);
          enemy.cooldown = 180;
        }
      }
      
      if (enemy.type === EnemyType.BOSS_DASHER) {
        if (!enemy.state) enemy.state = { mode: 'chase', timer: 0 };
        if (enemy.state.mode === 'chase') {
          enemy.pos.x += (dx / dist) * enemy.speed;
          enemy.pos.y += (dy / dist) * enemy.speed;
          enemy.state.timer++;
          if (enemy.state.timer > 120) {
            enemy.state.mode = 'dash';
            enemy.state.timer = 0;
            enemy.state.dir = { x: dx / dist, y: dy / dist };
          }
        } else if (enemy.state.mode === 'dash') {
          enemy.pos.x += enemy.state.dir.x * enemy.speed * 5;
          enemy.pos.y += enemy.state.dir.y * enemy.speed * 5;
          enemy.state.timer++;
          if (enemy.state.timer > 30) {
            enemy.state.mode = 'chase';
            enemy.state.timer = 0;
          }
        }
      } else if (enemy.type === EnemyType.BOSS_TELEPORTER) {
        if (!enemy.state) enemy.state = { timer: 0 };
        enemy.state.timer++;
        if (enemy.state.timer > 180) {
          enemy.pos.x = target.pos.x + (Math.random() - 0.5) * 100;
          enemy.pos.y = target.pos.y + (Math.random() - 0.5) * 100;
          enemy.state.timer = 0;
          this.triggerStomp(enemy.pos, 100, enemy.damage);
        }
      } else if (enemy.type === EnemyType.BOSS_PROJECTILE) {
        if (enemy.cooldown <= 0) {
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const targetPos = {
              x: enemy.pos.x + Math.cos(angle) * 100,
              y: enemy.pos.y + Math.sin(angle) * 100
            };
            this.shootProjectile(enemy.pos, targetPos, enemy.damage, false);
          }
          enemy.cooldown = 120;
        }
      }

      if (enemy.cooldown > 0) enemy.cooldown--;
    });
  }

  updateProjectiles() {
    this.state.projectiles = this.state.projectiles.filter(p => {
      p.pos.x += p.vel.x;
      p.pos.y += p.vel.y;
      p.life--;
      return p.life > 0 && 
             p.pos.x > 0 && p.pos.x < CANVAS_WIDTH && 
             p.pos.y > 0 && p.pos.y < CANVAS_HEIGHT;
    });
  }

  shootProjectile(from: Vector2D, to: Vector2D, damage: number, fromPlayer: boolean) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const speed = 5;
    this.state.projectiles.push({
      id: Math.random().toString(),
      pos: { ...from },
      vel: { x: (dx / dist) * speed, y: (dy / dist) * speed },
      damage,
      fromPlayer,
      radius: 5,
      life: 200
    });
  }

  triggerStomp(pos: Vector2D, radius: number, damage: number) {
    // Visual effect and damage
    this.state.players.forEach(p => {
      const d = Math.sqrt(Math.pow(p.pos.x - pos.x, 2) + Math.pow(p.pos.y - pos.y, 2));
      if (d < radius && !p.isKnocked) {
        p.health -= damage;
        if (p.health <= 0) {
          p.health = 0;
          p.isKnocked = true;
        }
      }
    });
  }

  checkCollisions() {
    // Enemy-Player collision (basic touch damage)
    this.state.enemies.forEach(enemy => {
      this.state.players.forEach(p => {
        if (p.isKnocked) return;
        const d = Math.sqrt(Math.pow(p.pos.x - enemy.pos.x, 2) + Math.pow(p.pos.y - enemy.pos.y, 2));
        if (d < PLAYER_RADIUS + 15) {
          p.health -= 0.1; // Tick damage
          if (p.health <= 0) {
            p.health = 0;
            p.isKnocked = true;
          }
        }
      });
    });

    // Projectile-Target collision
    this.state.projectiles.forEach(proj => {
      if (proj.fromPlayer) {
        this.state.enemies.forEach(enemy => {
          const d = Math.sqrt(Math.pow(proj.pos.x - enemy.pos.x, 2) + Math.pow(proj.pos.y - enemy.pos.y, 2));
          if (d < proj.radius + 20) {
            enemy.health -= proj.damage;
            proj.life = 0;
          }
        });
      } else {
        this.state.players.forEach(p => {
          if (p.isKnocked) return;
          const d = Math.sqrt(Math.pow(proj.pos.x - p.pos.x, 2) + Math.pow(proj.pos.y - p.pos.y, 2));
          if (d < proj.radius + PLAYER_RADIUS) {
            p.health -= proj.damage;
            proj.life = 0;
            if (p.health <= 0) {
              p.health = 0;
              p.isKnocked = true;
            }
          }
        });
      }
    });

    // Filter dead enemies
    this.state.enemies = this.state.enemies.filter(enemy => {
      if (enemy.health <= 0) {
        this.state.enemiesKilled++;
        this.state.gold += Math.floor(10 * this.state.stats.luck);
        if (enemy.type.startsWith('BOSS')) {
            this.state.bossesKilled++;
            this.state.gold += 500;
        }
        return false;
      }
      if (enemy.flash > 0) enemy.flash--;
      return true;
    });
  }

  damageEnemy(enemy: EnemyData, damage: number) {
      enemy.health -= damage;
      enemy.flash = 5;
  }

  checkWaveStatus() {
    if (this.state.enemies.length === 0 && !this.state.shopOpen) {
      // Wave clear
      this.state.shopOpen = true;
    }
  }

  startNextWave() {
    this.state.wave++;
    this.state.shopOpen = false;
    this.spawnEnemies();
  }

  spawnEnemies() {
    const isBossWave = this.state.wave % 10 === 0;
    const count = isBossWave ? 1 : 5 + this.state.wave * 2;
    const scaling = 1 + (this.state.wave * 0.1);

    for (let i = 0; i < count; i++) {
      let type = EnemyType.BASIC;
      if (isBossWave) {
        const bossTypes = [EnemyType.BOSS_DASHER, EnemyType.BOSS_TELEPORTER, EnemyType.BOSS_PROJECTILE];
        type = bossTypes[Math.floor(Math.random() * bossTypes.length)];
      } else if (this.state.wave > 3 && Math.random() < 0.2) {
        type = EnemyType.SHOOTER;
      } else if (this.state.wave > 6 && Math.random() < 0.15) {
        type = EnemyType.STOMPER;
      }

      const angle = Math.random() * Math.PI * 2;
      const dist = 600;
      this.state.enemies.push({
        id: Math.random().toString(),
        type,
        pos: {
          x: CANVAS_WIDTH / 2 + Math.cos(angle) * dist,
          y: CANVAS_HEIGHT / 2 + Math.sin(angle) * dist
        },
        health: (isBossWave ? 500 : 20) * scaling,
        maxHealth: (isBossWave ? 500 : 20) * scaling,
        speed: (isBossWave ? 2 : 1.5) * (1 + this.state.wave * 0.02),
        damage: (isBossWave ? 20 : 5) * scaling,
        lastAttackTime: 0,
        cooldown: 0,
        flash: 0
      });
    }
  }

  handlePlayerAttack(playerIndex: number, isSpecial: boolean) {
    const player = this.state.players[playerIndex];
    if (player.isKnocked) return;
    
    const weapon = WEAPON_DATA[player.weapon];
    const now = Date.now();
    if (now - player.lastAttackTime < weapon.cooldown * 16) return;

    if (isSpecial) {
      if (this.state.energy < weapon.specialCost) return;
      this.state.energy -= weapon.specialCost;
      this.performSpecialAttack(playerIndex);
    } else {
      this.performBasicAttack(playerIndex);
    }
    player.lastAttackTime = now;
  }

  performBasicAttack(playerIndex: number) {
    const player = this.state.players[playerIndex];
    const weapon = WEAPON_DATA[player.weapon];
    const damage = weapon.damage * this.state.stats.damage;
    
    // Find enemies in range
    this.state.enemies.forEach(enemy => {
      const d = Math.sqrt(Math.pow(enemy.pos.x - player.pos.x, 2) + Math.pow(enemy.pos.y - player.pos.y, 2));
      if (d < weapon.range) {
        this.damageEnemy(enemy, damage);
      }
    });
  }

  performSpecialAttack(playerIndex: number) {
    const player = this.state.players[playerIndex];
    const type = player.weapon;
    const damage = WEAPON_DATA[type].damage * this.state.stats.damage * 3;

    switch (type) {
      case WeaponType.DASH_SWORD:
        const dashDist = 200;
        const dx = Math.random() - 0.5;
        const dy = Math.random() - 0.5;
        const mag = Math.sqrt(dx * dx + dy * dy) || 1;
        player.pos.x += (dx / mag) * dashDist;
        player.pos.y += (dy / mag) * dashDist;
        this.triggerStomp(player.pos, 100, damage);
        break;
      case WeaponType.GREATSWORD:
        this.triggerStomp(player.pos, 150, damage);
        break;
      case WeaponType.STORM_STAFF:
        let hitCount = 0;
        this.state.enemies.forEach(enemy => {
          if (hitCount < 5) {
            const d = Math.sqrt(Math.pow(enemy.pos.x - player.pos.x, 2) + Math.pow(enemy.pos.y - player.pos.y, 2));
            if (d < 300) {
              this.damageEnemy(enemy, damage);
              hitCount++;
            }
          }
        });
        break;
      case WeaponType.HAMMER:
        this.triggerStomp(player.pos, 200, damage * 1.5);
        break;
    }
  }
  
  upgradeStat(stat: string) {
    const cost = Math.floor(100 * (stat === 'health' || stat === 'maxHealth' ? this.state.stats.maxHealth / 100 : this.state.stats[stat]));
    if (this.state.gold >= cost) {
        this.state.gold -= cost;
        if (stat === 'health' || stat === 'maxHealth') {
            this.state.stats.maxHealth += 20;
            this.state.players.forEach(p => {
                p.maxHealth = this.state.stats.maxHealth;
                p.health = p.maxHealth;
            });
        } else {
            this.state.stats[stat] += 0.2;
        }
    }
  }

  buyWeapon(playerIndex: number, weapon: WeaponType) {
    const cost = WEAPON_DATA[weapon].price;
    if (this.state.gold >= cost) {
      this.state.gold -= cost;
      this.state.players[playerIndex].weapon = weapon;
    }
  }
}
