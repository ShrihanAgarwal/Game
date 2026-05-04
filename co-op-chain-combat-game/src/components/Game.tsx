
import React, { useEffect, useRef, useState } from 'react';
import { GameEngine, CANVAS_WIDTH, CANVAS_HEIGHT, PLAYER_RADIUS, WEAPON_DATA } from '../game/engine';
import { WeaponType, EnemyType } from '../game/types';
import { ShoppingCart, Sword, Zap, Trophy, Skull } from 'lucide-react';

export const Game: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine>(new GameEngine());
  const [gameState, setGameState] = useState(engineRef.current.state);

  useEffect(() => {
    const engine = engineRef.current;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      engine.keys.add(e.key);
      if (e.key === 'q') engine.handlePlayerAttack(0, false);
      if (e.key === 'e') engine.handlePlayerAttack(0, true);
      if (e.key === 'm') engine.handlePlayerAttack(1, false);
      if (e.key === '.') engine.handlePlayerAttack(1, true);
    };
    
    const handleKeyUp = (e: KeyboardEvent) => engine.keys.delete(e.key);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const loop = () => {
      engine.update();
      render();
      setGameState({ ...engine.state });
      requestAnimationFrame(loop);
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const state = engine.state;

      // Clear
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw Grid
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      for (let i = 0; i < CANVAS_WIDTH; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let i = 0; i < CANVAS_HEIGHT; i += 50) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(CANVAS_WIDTH, i);
        ctx.stroke();
      }

      // Draw Chain
      const p1 = state.players[0];
      const p2 = state.players[1];
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p1.pos.x, p1.pos.y);
      ctx.lineTo(p2.pos.x, p2.pos.y);
      ctx.stroke();

      // Draw Enemies
      state.enemies.forEach(enemy => {
        ctx.fillStyle = enemy.type.startsWith('BOSS') ? '#ff00ff' : 
                        enemy.type === EnemyType.SHOOTER ? '#ffaa00' :
                        enemy.type === EnemyType.STOMPER ? '#aa00ff' : '#ff3333';
        const size = enemy.type.startsWith('BOSS') ? 40 : 15;
        ctx.beginPath();
        ctx.arc(enemy.pos.x, enemy.pos.y, size, 0, Math.PI * 2);
        ctx.fill();

        // HP Bar
        ctx.fillStyle = '#000';
        ctx.fillRect(enemy.pos.x - 20, enemy.pos.y - size - 10, 40, 5);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(enemy.pos.x - 20, enemy.pos.y - size - 10, 40 * (enemy.health / enemy.maxHealth), 5);
      });

      // Draw Projectiles
      state.projectiles.forEach(p => {
        ctx.fillStyle = p.fromPlayer ? '#00ffff' : '#ff0000';
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Players
      state.players.forEach((p, i) => {
        ctx.fillStyle = p.isKnocked ? '#555' : (i === 0 ? '#4444ff' : '#44ff44');
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        if (p.reviveProgress > 0) {
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(p.pos.x, p.pos.y, PLAYER_RADIUS + 5, 0, (p.reviveProgress / 180) * Math.PI * 2);
            ctx.stroke();
        }

        // Player UI (small bars above head)
        ctx.fillStyle = '#000';
        ctx.fillRect(p.pos.x - 20, p.pos.y - 35, 40, 5);
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(p.pos.x - 20, p.pos.y - 35, 40 * (p.health / p.maxHealth), 5);
      });
    };

    const frameId = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(frameId);
    };
  }, []);

  const handleBuyStat = (stat: string) => engineRef.current.upgradeStat(stat);
  const handleBuyWeapon = (pIdx: number, w: WeaponType) => engineRef.current.buyWeapon(pIdx, w);
  const handleNextWave = () => engineRef.current.startNextWave();

  return (
    <div className="relative w-full h-screen bg-gray-900 flex flex-col items-center justify-center overflow-hidden font-sans text-white">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="rounded-lg shadow-2xl border-4 border-gray-800"
        />

        {/* HUD */}
        <div className="absolute top-4 left-4 right-4 flex justify-between pointer-events-none">
          <div className="flex gap-4">
            <div className="bg-black/60 p-3 rounded-lg flex items-center gap-2">
              <Trophy className="text-yellow-400" size={24} />
              <span className="text-xl font-bold">Wave {gameState.wave}</span>
            </div>
            <div className="bg-black/60 p-3 rounded-lg flex items-center gap-2">
              <Sword className="text-red-400" size={24} />
              <span className="text-xl font-bold">{gameState.gold} Gold</span>
            </div>
          </div>

          <div className="bg-black/60 p-3 rounded-lg flex flex-col gap-2 min-w-[200px]">
            <div className="flex items-center gap-2">
              <Zap className="text-blue-400" size={20} />
              <div className="w-full bg-gray-700 h-3 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-400 h-full transition-all duration-300" 
                  style={{ width: `${(gameState.energy / gameState.maxEnergy) * 100}%` }} 
                />
              </div>
            </div>
            <div className="text-xs text-center">Energy Pool</div>
          </div>
        </div>

        {/* Shop Modal */}
        {gameState.shopOpen && !gameState.isGameOver && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm">
            <div className="bg-gray-800 p-8 rounded-2xl max-w-4xl w-full border-2 border-yellow-500/30">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-4xl font-bold flex items-center gap-3">
                  <ShoppingCart className="text-yellow-400" /> Wave {gameState.wave} Complete!
                </h2>
                <div className="text-2xl font-bold text-yellow-400">{gameState.gold} Gold</div>
              </div>

              <div className="grid grid-cols-2 gap-8">
                {/* Stats Upgrades */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold border-b border-gray-700 pb-2">Shared Upgrades</h3>
                  {['maxHealth', 'damage', 'attackSpeed', 'luck'].map(stat => (
                    <button
                      key={stat}
                      onClick={() => handleBuyStat(stat)}
                      className="w-full bg-gray-700 hover:bg-gray-600 p-4 rounded-xl flex justify-between items-center transition-colors"
                    >
                      <span className="capitalize">{stat.replace('max', 'Max ')}</span>
                      <span className="text-yellow-400 font-mono">{Math.floor(100 * (stat === 'maxHealth' ? gameState.stats.maxHealth / 100 : gameState.stats[stat]))} G</span>
                    </button>
                  ))}
                </div>

                {/* Weapon Shop */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold border-b border-gray-700 pb-2">Weapons</h3>
                  <div className="grid grid-cols-1 gap-2 overflow-y-auto max-h-[300px] pr-2">
                    {Object.entries(WEAPON_DATA).map(([key, data]: [any, any]) => {
                      if (key === WeaponType.FISTS) return null;
                      return (
                        <div key={key} className="bg-gray-700 p-3 rounded-xl flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-blue-300">{key.replace('_', ' ')}</span>
                            <span className="text-yellow-400">{data.price} G</span>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleBuyWeapon(0, key)}
                              className="flex-1 bg-blue-600 hover:bg-blue-500 py-1 rounded text-xs"
                            > P1 Buy </button>
                            <button 
                              onClick={() => handleBuyWeapon(1, key)}
                              className="flex-1 bg-green-600 hover:bg-green-500 py-1 rounded text-xs"
                            > P2 Buy </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                onClick={handleNextWave}
                className="mt-8 w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-4 rounded-xl text-xl shadow-lg transition-transform active:scale-95"
              >
                START NEXT WAVE
              </button>
            </div>
          </div>
        )}

        {/* Game Over */}
        {gameState.isGameOver && (
          <div className="absolute inset-0 bg-black/90 flex items-center justify-center p-8 backdrop-blur-md">
            <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
              <Skull size={100} className="mx-auto text-red-500 mb-4" />
              <h1 className="text-6xl font-black text-red-500 tracking-tighter">GAME OVER</h1>
              <div className="grid grid-cols-2 gap-8 text-2xl font-bold">
                <div className="bg-gray-800 p-6 rounded-2xl">
                    <div className="text-gray-400 text-sm uppercase">Gold Earned</div>
                    <div className="text-yellow-400 text-4xl">{gameState.gold}</div>
                </div>
                <div className="bg-gray-800 p-6 rounded-2xl">
                    <div className="text-gray-400 text-sm uppercase">Waves Cleared</div>
                    <div className="text-white text-4xl">{gameState.wave - 1}</div>
                </div>
                <div className="bg-gray-800 p-6 rounded-2xl">
                    <div className="text-gray-400 text-sm uppercase">Enemies Killed</div>
                    <div className="text-red-400 text-4xl">{gameState.enemiesKilled}</div>
                </div>
                <div className="bg-gray-800 p-6 rounded-2xl">
                    <div className="text-gray-400 text-sm uppercase">Bosses Slain</div>
                    <div className="text-purple-400 text-4xl">{gameState.bossesKilled}</div>
                </div>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="px-12 py-4 bg-white text-black font-black text-2xl rounded-full hover:scale-105 transition-transform"
              >
                PLAY AGAIN
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-8 flex gap-12 text-gray-400 bg-black/30 p-4 rounded-2xl backdrop-blur-sm">
        <div className="flex flex-col gap-1">
          <span className="text-blue-400 font-bold uppercase text-xs">Player 1</span>
          <span>WASD to Move</span>
          <span>Q: Attack / E: Special</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-green-400 font-bold uppercase text-xs">Player 2</span>
          <span>Arrows to Move</span>
          <span>M: Attack / .: Special</span>
        </div>
        <div className="flex flex-col gap-1 max-w-xs">
          <span className="text-yellow-400 font-bold uppercase text-xs">Co-op</span>
          <span>Stay close to revive! Shared Energy & Upgrades. Don't let the chain break you.</span>
        </div>
      </div>
    </div>
  );
};
