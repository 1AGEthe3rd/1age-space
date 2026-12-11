// Preview-only gameplay state; no real flight or payment operations.
const runwayHalfWidth = 20;
const runwayHalfLength = 550;
const terrainClearance = 8;

function overRunway(x, z) {
  return Math.abs(x) <= runwayHalfWidth && Math.abs(z) <= runwayHalfLength;
}

export function createSpaceshipArrival(search, airport) {
  const params = new URLSearchParams(search);
  if (params.get('arrival') !== 'spaceship' || !['pdx','dca'].includes(airport)) return null;
  if (params.has('airport') && params.get('airport') !== airport) return null;
  if (params.has('flightVersion') && params.get('flightVersion') !== '1') return null;
  const state = {x:0,y:120,z:-420,yaw:Math.PI,speed:0,landed:false};
  return {
    state,
    tick(dt, controls = {}) {
      if (state.landed) return;
      dt = Math.min(.05, Math.max(0, Number(dt)||0));
      const axis = v => Math.max(-1,Math.min(1,Number(v)||0));
      state.yaw += axis(controls.turn)*dt;
      state.speed = Math.max(0,Math.min(60,state.speed+axis(controls.throttle)*18*dt));
      const lowOverRunway = state.y < terrainClearance && overRunway(state.x, state.z);
      const xLimit = lowOverRunway ? runwayHalfWidth : 450;
      const zLimit = lowOverRunway ? runwayHalfLength : 700;
      state.x = Math.max(-xLimit, Math.min(xLimit, state.x - Math.sin(state.yaw) * state.speed * dt));
      state.z = Math.max(-zLimit, Math.min(zLimit, state.z - Math.cos(state.yaw) * state.speed * dt));
      const floor = overRunway(state.x, state.z) ? 1 : terrainClearance;
      state.y = Math.max(floor, Math.min(300, state.y + axis(controls.climb) * 18 * dt));
    },
    depart() {
      if (!state.landed) return false;
      state.landed=false;
      state.departing=true;
      return true;
    },
    readyForOrbit() {
      return !!state.departing && !state.landed && state.y>=295;
    },
    confirmLanding() {
      if (state.landed || ![state.x,state.y,state.z,state.speed].every(Number.isFinite) || state.y<1 || state.y>1.5 || state.speed<0 || state.speed>2 || !overRunway(state.x, state.z)) return false;
      state.landed=true;
      state.departing=false;
      state.speed=0;
      return true;
    }
  };
}
