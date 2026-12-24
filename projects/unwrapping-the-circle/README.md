# Unwrapping the circle

Six local experiments written with native JavaScript, SVG and a shared `wave-lab` custom element. Andur Carr supplied the dream, the question and the variation on the title song of *The Phantom of the Opera*. The implementation, educational text and checks were developed with AI assistance. There are no recordings, external runtime dependencies, network data requests or background animations.

From the site root run `python3 -m http.server 8000 --bind 127.0.0.1`, then open [the page](http://127.0.0.1:8000/projects/unwrapping-the-circle/). Use `node projects/unwrapping-the-circle/check.mjs` and `python3 scripts/check-site.py` for automated checks.

## What the pictures represent

1. An orthographic view of a two-turn helix of unit radius and axial length 7.5. The camera rotates about the vertical axis. Magnification adjusts to fit. The trace control moves a point through the parameter space. A side view plots height against axial distance. Unrolling the circumference alone gives a line.
2. A snapshot of a one-dimensional momentum eigenstate with a positive momentum in multiples of h/(4 nm). The relative amplitude has unit magnitude. This idealization has no finite total probability on an infinite line.
3. One frictionless harmonic oscillator, equal instantaneous velocity increments, initially at rest. The vector diagram sums contributions at the last kick, newest first. Its scale adjusts for clarity. The bars share a scale from zero to the number of pushes. The test compares the geometric sum to iterated free evolution and velocity increments.
4. A one-dimensional periodic coordinate without magnetic flux. Radial displacement visualizes the real part. The two arrow diagrams compare both components and the integer test avoids a floating-point equality check on trigonometric values. Fractional windings deliberately violate the boundary condition.
5. Coherent sum of one to nine consecutive momentum states around the unit ring. The arrows share a scale within each view. Density is relative to uniform, with fixed scale. The test checks the first zero, closure and integrated density.
6. A family of minimum-uncertainty Gaussian wave packets at one instant. The plots use analytic probability densities for the offsets from mean position and mean momentum. Units are nm and ħ/nm. Full distributions extend outside the displayed window. Numerical integration checks normalization and variance.

The diagram tests exercise generated markup and model behavior. Actual layout, keyboard, resizing and assistive technology require browser checks. References are in the page.
