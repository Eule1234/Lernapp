const test = require('node:test');
const assert = require('node:assert/strict');
const { browser } = require('./app');
const { page, Element } = require('./element');

function setup(reduced = false) {
  const { scope, window, load } = browser();
  const media = Object.assign(new EventTarget(), {matches:reduced});
  scope.matchMedia = () => media;
  const ui = page(scope,['.greeting']);
  const timers = new Map();
  scope.setTimeout = (fn, delay) => { timers.set(delay,fn); return delay; };
  scope.clearTimeout = delay => timers.delete(delay);
  class Animated extends Element {
    animate() {
      this.animation = {cancelled:false, cancel() { this.cancelled = true; }};
      return this.animation;
    }
    getBoundingClientRect() { return {width:300,height:200,top:0,left:0}; }
  }
  scope.Element = Animated;
  scope.Image = Animated;
  scope.document.createElement = tag => new Animated(tag);
  const motion = load('fuchs','foxMotion');
  return { motion, media, timers, window, greeting:ui['.greeting'], board:new Animated('main') };
}

test('Bei reduzierter Bewegung bleiben Winken, Fehleranimation und Konfetti aus', () => {
  const { motion, board, greeting, window, timers } = setup(true);
  window.dispatchEvent(new Event('pageshow'));
  motion.encourage(board);
  motion.finishRound(board);
  assert.equal(greeting.classes.has('waving'),false);
  assert.equal(timers.size,0);
  assert.equal(board.children.length,0);
});

test('Die Begrüssung kann nach dem Ende erneut gestartet werden', () => {
  const { greeting, window } = setup();
  window.dispatchEvent(new Event('pageshow'));
  assert.ok(greeting.classes.has('waving'));
  greeting.dispatchEvent(new Event('animationend'));
  assert.equal(greeting.classes.has('waving'),false);
  greeting.dispatchEvent(new Event('click'));
  assert.ok(greeting.classes.has('waving'));
});

test('Rundenabschluss wirft zweimal Konfetti und räumt alle Ebenen wieder auf', () => {
  const { motion, board, timers } = setup();
  motion.finishRound(board);
  const layer = board.querySelector('.fox-burst');
  const [first,second,end] = [...timers.values()];
  first();
  const count = layer.children.length;
  assert.ok(count>0);
  second();
  assert.ok(layer.children.length>count);
  end();
  assert.equal(board.children.length,0);
  assert.equal(timers.size,0);
});

test('Fehlerreaktion endet ohne Konfetti und Seitenwechsel stoppt den Jubel', () => {
  const { motion, board, window, timers } = setup();
  motion.encourage(board);
  assert.equal(board.querySelector('.fox-burst'),null);
  board.querySelector('.fox-guest').animation.onfinish();
  assert.equal(board.children.length,0);
  motion.celebrate(board);
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(timers.size,0);
  assert.equal(board.children.length,0);
});
