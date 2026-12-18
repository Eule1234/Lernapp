// Kleine Testobjekte für die DOM-Schnittstellen der Seitenlogik.
// Sie simulieren weder Layout noch echtes Browser-Verhalten.
class Element extends EventTarget {
  constructor(tag = 'div') {
    super();
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.attributes = new Map();
    this.style = { setProperty: (key,value) => { this.style[key] = value; } };
    this.classList = {
      contains: key => this.classes.has(key),
      add: key => this.classes.add(key),
      remove: (...keys) => keys.forEach(key => this.classes.delete(key)),
      toggle: (key, on) => on ? this.classes.add(key) : this.classes.delete(key)
    };
    this.classes = new Set();
    this.hidden = false;
    this.open = false;
    this.textContent = '';
  }
  set value(input) { this._value = String(input); }
  get value() { return this._value ?? ''; }
  append(...nodes) {
    for (const item of nodes) {
      const node = typeof item === "string" ? Object.assign(new Element("#text"), {textContent:item}) : item;
      node.parent = this;
      this.children.push(node);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.textContent = '';
    this.append(...nodes);
  }
  remove() {
    this.parent.children = this.parent.children.filter(node => node !== this);
  }
  get parentElement() { return this.parent; }
  get isConnected() { return Boolean(this.parent); }
  get text() { return [this.textContent,...this.children.map(c=>c.text)].join(' '); }
  setAttribute(key,value) { this.attributes.set(key,value); }
  hasAttribute(key) { return this.attributes.has(key); }
  removeAttribute(key) { this.attributes.delete(key); }
  showModal() { this.open = true; }
  close() {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  }
  focus() { this.focused = true; }
  blur() { this.focused = false; }
  querySelector(selector) {
    return this.children.find(el => (el.className || '').split(' ').some(key => selector === '.' + key) ||
      selector === '#' + el.id || el.tagName === selector.toUpperCase()) || null;
  }
}

function page(scope, selectors) {
  const nodes = Object.fromEntries(selectors.map(key => [key,new Element()]));
  const document = new EventTarget();
  document.body = new Element('body');
  document.createElement = tag => new Element(tag);
  document.querySelector = key => nodes[key] ?? null;
  scope.document = document;
  return nodes;
}

module.exports = { Element, page };
