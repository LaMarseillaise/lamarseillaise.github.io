// All angles in radians unless a control explicitly uses degrees or turns.
export const tau = 2 * Math.PI;
export const phase = turns => [Math.cos(tau * turns), Math.sin(tau * turns)];

// Orthographic projection of a unit-radius helix with its axis along z.
// At zero tilt both turns project to one circle. At 90°, z is horizontal.
export function project(turns, degrees, length, radius = 1, angle = turns) {
  const [x, y] = phase(angle);
  const z = length * (turns / 2 - .5);
  const a = degrees * tau / 360;
  return [z * Math.sin(a) + x * radius * Math.cos(a), y * radius,
          z * Math.cos(a) - x * radius * Math.sin(a)];
}

// Measure x in nm and p in units of h / (4 nm).
export function matter(momentum, x) {
  const wavelength = 4 / momentum;
  const [real, imaginary] = phase(x / wavelength);
  return {wavelength, real, imaginary, density: real ** 2 + imaginary ** 2};
}

// Free motion rotates v + i ωy. Each instantaneous push adds one unit to v.
// Order the summands from newest to oldest at the instant of the last push.
export function impulses(interval, count) {
  let x = 0, y = 0;
  const path = [[x, y]];
  for (let k = 0; k < count; k++) {
    const [dx, dy] = phase(k * interval);
    x += dx;
    y += dy;
    path.push([x, y]);
  }
  return {path, amplitude: Math.hypot(x, y)};
}

export function seam(turns) {
  const [x, y] = phase(turns);
  return {gap: Math.hypot(x - 1, y), match: Number.isInteger(turns)};
}

// Minimum-uncertainty Gaussian at a single instant. Coordinates are offsets
// from the respective means, in nm and ħ/nm. These are probability densities.
export function packet(sigmaX) {
  const sigmaP = .5 / sigmaX;
  const normal = sigma => x => Math.exp(-.5 * (x / sigma) ** 2) / (sigma * Math.sqrt(tau));
  return {sigmaX, sigmaP, position: normal(sigmaX), momentum: normal(sigmaP)};
}

// At t=0, an equal superposition of ring states with windings 1 through n.
// Fractions of a lap are measured from the midpoint of the unrolled plot.
// Orthogonality makes the normalization 1/sqrt(n) on a ring of unit length.
export function superpose(n, offset) {
  let re=0, im=0;
  const arrows=[[0,0]];
  for(let m=1;m<=n;m++){
    const [x,y]=phase(m*offset);
    re+=x; im+=y;
    arrows.push([re,im]);
  }
  return {arrows, density:(re*re+im*im)/n};
}
