import {diagrams} from './diagrams.mjs';

const display = {
  tilt: n => n+'°',
  turn: n => n+' turns',
  momentum: n => n+'×',
  point: n => n.toFixed(2)+' nm',
  count: String,
  waves: String,
  probe: n => n+' lap',
  beats: n => n.toFixed(2)+(n===1?' cycle':' cycles'),
  winding: String,
  spread: n => n.toFixed(2)+' nm'
};

class WaveLab extends HTMLElement {
  connectedCallback() {
    this.render = diagrams[this.dataset.experiment];
    this.svg = this.querySelector('svg');
    this.controls = [...this.querySelectorAll('input')];
    this.play = this.querySelector('[data-play]');
    this.readout = this.querySelector('[data-readout]');
    this.status = document.createElement('span');
    this.status.className = 'visually-hidden';
    this.status.setAttribute('role','status');
    this.append(this.status);
    this.events = new AbortController();
    const {signal} = this.events;
    this.addEventListener('input', e => {
      if (e.target.id === 'turn') this.stop();
      this.draw();
    }, {signal});
    this.addEventListener('change', () => this.announce(), {signal});
    this.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button === this.play) return this.togglePlay();
      const field = this.querySelector('#'+button.dataset.set);
      if (field.id === 'turn') this.stop();
      field.value = button.value;
      this.draw();
      this.announce();
    }, {signal});
    this.resize = new ResizeObserver(() => this.draw());
    this.resize.observe(this);
    this.draw();
  }

  disconnectedCallback() {
    this.stop();
    this.events.abort();
    this.resize.disconnect();
    this.status.remove();
  }

  draw() {
    const values = {};
    for (const input of this.controls) {
      const value = input.valueAsNumber;
      values[input.id] = value;
      const label = display[input.id](value);
      this.querySelector('[data-for="'+input.id+'"]').textContent = label;
      input.setAttribute('aria-valuetext',label);
    }
    for (const button of this.querySelectorAll('[data-set]')) {
      if (button.dataset.set !== 'turn') {
        button.setAttribute('aria-pressed',values[button.dataset.set] === Number(button.value));
      }
    }
    const width = Math.max(210, Math.floor(this.svg.getBoundingClientRect().width));
    const {h,svg,badge,desc,readout} = this.render(width,values);
    this.svg.setAttribute('viewBox','0 0 '+width+' '+h);
    this.svg.setAttribute('aria-label',desc);
    this.svg.innerHTML = svg;
    this.querySelector('[data-badge]').textContent = badge;
    this.readout.textContent = readout;
  }

  announce() {
    this.status.textContent = this.svg.getAttribute('aria-label');
  }

  stop() {
    if (this.frame != null) cancelAnimationFrame(this.frame);
    this.frame = null;
    if (this.play) this.play.textContent = 'Trace the curve';
  }

  togglePlay() {
    if (this.frame != null) {
      this.stop();
      this.announce();
      return;
    }
    const input = this.querySelector('#turn');
    const initial = input.valueAsNumber === 2 ? 0 : input.valueAsNumber;
    const start = performance.now();
    this.play.textContent = 'Pause';
    const tick = time => {
      input.value = Math.min(2,initial+Math.max(0,time-start)/5000);
      this.draw();
      if (input.valueAsNumber >= 2) {
        this.stop();
        this.announce();
      } else this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
customElements.define('wave-lab',WaveLab);
