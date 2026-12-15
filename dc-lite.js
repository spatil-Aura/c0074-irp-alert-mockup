/*
 * dc-lite.js: a small, dependency-free renderer for the prototype pages.
 * It understands the template syntax the mockups use:
 *   {{ path.to.value }} holes in text and attributes
 *   <sc-if value="{{ x }}"> ... </sc-if>
 *   <sc-for list="{{ items }}" as="item"> ... </sc-for>
 *   onClick="{{ handler }}" event bindings
 *   <script data-dc-script> class Component extends DCLogic { renderVals() {...} }
 * Props come from the script's data-props defaults, overridden by URL query params.
 */
(function () {
  'use strict';

  var HOLE = /\{\{\s*([\w.$]+)\s*\}\}/g;
  var ONE_HOLE = /^\s*\{\{\s*([\w.$]+)\s*\}\}\s*$/;

  function lookup(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    var parts = path.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) {
      var v = lookup(scope, p);
      return v == null ? '' : String(v);
    });
  }

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state, patch);
    if (this.__render) this.__render();
  };

  function readProps(script) {
    var defs = {};
    try { defs = JSON.parse(script.getAttribute('data-props') || '{}'); } catch (e) { defs = {}; }
    var props = {};
    Object.keys(defs).forEach(function (k) {
      if (k.charAt(0) !== '$' && defs[k] && 'default' in defs[k]) props[k] = defs[k]['default'];
    });
    var q = new URLSearchParams(window.location.search);
    q.forEach(function (val, key) {
      if (val === 'true') props[key] = true;
      else if (val === 'false') props[key] = false;
      else props[key] = val;
    });
    return props;
  }

  // Render a template node into real nodes, appended to `out`.
  function renderNode(node, scope, out) {
    if (node.nodeType === 3) {
      out.appendChild(document.createTextNode(interp(node.nodeValue, scope)));
      return;
    }
    if (node.nodeType !== 1) return;

    if (node.tagName === 'TEMPLATE' && node.hasAttribute('data-sc-if')) {
      var m = ONE_HOLE.exec(node.getAttribute('value') || '');
      if (m && lookup(scope, m[1])) renderChildren(node.content, scope, out);
      return;
    }
    if (node.tagName === 'TEMPLATE' && node.hasAttribute('data-sc-for')) {
      var lm = ONE_HOLE.exec(node.getAttribute('list') || '');
      var list = lm ? lookup(scope, lm[1]) : null;
      var as = node.getAttribute('as') || 'item';
      (list || []).forEach(function (item, i) {
        var s = Object.create(scope);
        s[as] = item;
        s.$index = i;
        renderChildren(node.content, s, out);
      });
      return;
    }

    var el = node.namespaceURI === 'http://www.w3.org/1999/xhtml'
      ? document.createElement(node.tagName.toLowerCase())
      : document.createElementNS(node.namespaceURI, node.tagName);
    for (var a = 0; a < node.attributes.length; a++) {
      var attr = node.attributes[a];
      var name = attr.name;
      var val = attr.value;
      if (val.indexOf('{{') === -1) { el.setAttribute(name, val); continue; }
      if (/^on/i.test(name)) {
        var hm = ONE_HOLE.exec(val);
        var fn = hm ? lookup(scope, hm[1]) : null;
        if (typeof fn === 'function') el.addEventListener(name.slice(2).toLowerCase(), fn);
        continue;
      }
      el.setAttribute(name, interp(val, scope));
    }
    var src = node.tagName === 'TEMPLATE' ? node.content : node;
    renderChildren(src, scope, el);
    if (el.tagName === 'INPUT' && el.hasAttribute('value')) el.value = el.getAttribute('value');
    out.appendChild(el);
  }

  function renderChildren(parent, scope, out) {
    for (var c = parent.firstChild; c; c = c.nextSibling) renderNode(c, scope, out);
  }

  function boot() {
    var host = document.querySelector('x-dc');
    var script = document.querySelector('script[data-dc-script]');
    if (!host || !script) return;

    // Move <helmet> contents (fonts, styles) into <head>.
    var helmet = host.querySelector('helmet');
    if (helmet) {
      while (helmet.firstChild) document.head.appendChild(helmet.firstChild);
      helmet.parentNode.removeChild(helmet);
    }

    // Use <template> for sc-if / sc-for so the HTML parser keeps them in place inside tables.
    var src = host.innerHTML
      .replace(/<sc-if\b/g, '<template data-sc-if')
      .replace(/<\/sc-if>/g, '</template>')
      .replace(/<sc-for\b/g, '<template data-sc-for')
      .replace(/<\/sc-for>/g, '</template>');
    var tpl = document.createElement('template');
    tpl.innerHTML = src;

    var Component = new Function('DCLogic', script.textContent + '\nreturn Component;')(DCLogic);
    var comp = new Component(readProps(script));

    var root = document.createElement('div');
    root.className = 'dc-root';
    host.parentNode.replaceChild(root, host);

    comp.__render = function () {
      var vals = comp.renderVals();
      var frag = document.createDocumentFragment();
      renderChildren(tpl.content, vals, frag);
      root.replaceChildren(frag);
      try { window.parent.postMessage({ type: 'dc-rendered' }, '*'); } catch (e) { /* standalone */ }
    };
    comp.__render();
  }

  // Esc on an open pop-up: press its × if it has one, otherwise its No (matches MAX today).
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var b = document.querySelector('[data-esc="1"]') || document.querySelector('[data-esc="2"]');
    if (b) { e.preventDefault(); b.click(); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
