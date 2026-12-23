
  // Vocabulary, identical to dataset.py
  const CHARS = ['<PAD>', '<BOS>', '<SEP>', '<EOS>', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '+', '-', '^', '*', ' '];
  const CHAR_TO_IDX = Object.fromEntries(CHARS.map((ch, i) => [ch, i]));
  const IDX_TO_CHAR = Object.fromEntries(CHARS.map((ch, i) => [i, ch]));
  const PAD_IDX = CHAR_TO_IDX['<PAD>'];
  const BOS_IDX = CHAR_TO_IDX['<BOS>'];
  const SEP_IDX = CHAR_TO_IDX['<SEP>'];
  const EOS_IDX = CHAR_TO_IDX['<EOS>'];
  const MAX_SEQ_LEN = 48;

  let session = null;
  let running = false;
  const $id = (id) => document.getElementById(id);

  // Parse a polynomial into [{c, e, neg}]. Returns {terms} or {error}.
  function parseTerms(raw) {
    const cleaned = (raw || '').replace(/\s+/g, '');
    if (!cleaned) return { error: 'Enter a polynomial, e.g. 9*x^3 + 4*x^2.' };
    if (cleaned.includes('.')) return { error: 'Decimals are not supported. Use whole-number coefficients.' };
    const parts = cleaned.replace(/-/g, '+-').split('+').filter(Boolean);
    const terms = [];
    for (let part of parts) {
      const neg = part.startsWith('-');
      if (neg) part = part.slice(1);
      let m = part.match(/^(?:(\d+)\*?)?x(?:\^(\d+))?$/);
      if (m) {
        terms.push({ c: m[1] ? Number(m[1]) : 1, e: m[2] !== undefined ? Number(m[2]) : 1, neg });
      } else if (/^\d+$/.test(part)) {
        terms.push({ c: Number(part), e: 0, neg });
      } else {
        return { error: `Could not parse "${neg ? '-' : ''}${part}". Use terms like 3*x^2, 5*x or 7.` };
      }
    }
    return terms.length ? { terms } : { error: 'No terms found.' };
  }

  function termStr(t) {
    const a = t.c;
    return t.e === 0 ? `${a}` : t.e === 1 ? `${a}*x` : `${a}*x^${t.e}`;
  }

  function formatTerms(terms) {
    return terms.map((t, i) =>
      i === 0 ? (t.neg ? '-' : '') + termStr(t) : (t.neg ? ' - ' : ' + ') + termStr(t)
    ).join('');
  }

  // Canonical model input: stable sort by descending power, uniform spacing. Like terms are NOT combined.
  function canonicalize(terms) {
    return terms.map((t, i) => ({ ...t, i }))
      .sort((a, b) => b.e - a.e || a.i - b.i);
  }

  // Combine like terms (used only for the secondary "simplified" line)
  function simplify(terms) {
    const sums = new Map();
    for (const t of terms) sums.set(t.e, (sums.get(t.e) || 0) + (t.neg ? -t.c : t.c));
    const out = [];
    for (const e of [...sums.keys()].sort((a, b) => b - a)) {
      const v = sums.get(e);
      if (v !== 0) out.push({ c: Math.abs(v), e, neg: v < 0 });
    }
    return out.length ? formatTerms(out) : '0';
  }

  // Soft warnings for inputs outside the training distribution
  function distributionWarnings(terms, reordered) {
    const w = [];
    if (terms.length < 2 || terms.length > 3) w.push(`Trained on 2–3 terms; this has ${terms.length}.`);
    if (terms.some(t => t.c < 1 || t.c > 9)) w.push('Trained on coefficients 1–9.');
    if (terms.some(t => t.e < 1 || t.e > 3)) w.push('Trained on powers 1–3 (no constants).');
    if (terms.some(t => t.neg)) w.push('Trained on positive terms only.');
    if (reordered) w.push('Terms were reordered into descending powers, the training format.');
    return w;
  }

  function toLatex(expr) {
    if (!expr || !expr.trim()) return '';
    return expr.replace(/\*/g, '').replace(/\^(\d+)/g, '^{$1}');
  }

  function renderMath(el, latexStr, fallbackText) {
    if (window.katex && latexStr) {
      try { katex.render(latexStr, el, { throwOnError: false }); return; } catch (e) {}
    }
    el.textContent = fallbackText;
  }

  function showWarn(items, isError) {
    const el = $id('warn');
    el.textContent = '';
    if (!items || !items.length) { el.hidden = true; return; }
    el.className = 'warn' + (isError ? ' error' : '');
    if (items.length === 1) {
      el.textContent = items[0];
    } else {
      const ul = document.createElement('ul');
      items.forEach(s => { const li = document.createElement('li'); li.textContent = s; ul.appendChild(li); });
      el.appendChild(ul);
    }
    el.hidden = false;
  }

  function renderInputPreview() {
    const raw = $id('expr').value;
    const previewEl = $id('inputPreview');
    if (!raw.trim()) { previewEl.textContent = '—'; return; }
    renderMath(previewEl, 'f(x) = ' + toLatex(raw), raw);
  }

  function setBusy(busy) {
    running = busy;
    $id('runBtn').disabled = busy || !session;
    $id('expr').disabled = busy || !session;
  }

  async function init() {
    renderInputPreview();
    try {
      session = await ort.InferenceSession.create('/blog/looping/looped_transformer.onnx', { executionProviders: ['wasm'] });
      $id('status').textContent = 'Model loaded successfully.';
      setBusy(false);
      renderInputPreview();
    } catch (e) {
      const hint = location.protocol === 'file:'
        ? ' This page is open via file://. Serve it over HTTP instead (e.g. run "python3 -m http.server" in this folder).'
        : '';
      $id('status').textContent = 'Failed to load model: ' + e.message + hint;
    }
  }

  async function runInference() {
    if (!session || running) return;
    const outputEl = $id('output');
    const extraEl = $id('outExtra');
    extraEl.textContent = '';
    showWarn([]);

    const parsed = parseTerms($id('expr').value);
    if (parsed.error) {
      $id('status').textContent = 'Input error.';
      outputEl.textContent = '—';
      showWarn([parsed.error], true);
      return;
    }
    const sorted = canonicalize(parsed.terms);
    const reordered = sorted.some((t, i) => t.i !== i);
    const inputStr = formatTerms(sorted);
    const prompt = [BOS_IDX, ...inputStr.split('').map(c => {
      if (!(c in CHAR_TO_IDX)) throw new Error(`Character "${c}" is not in the vocabulary.`);
      return CHAR_TO_IDX[c];
    }), SEP_IDX];
    if (prompt.length >= MAX_SEQ_LEN) {
      $id('status').textContent = 'Input error.';
      outputEl.textContent = '—';
      showWarn([`Input is too long: ${prompt.length} tokens including markers, limit ${MAX_SEQ_LEN - 1}. Use fewer or smaller terms.`], true);
      return;
    }

    const warnings = distributionWarnings(parsed.terms, reordered);
    setBusy(true);
    $id('status').textContent = `Running on canonical form: ${inputStr}`;
    outputEl.textContent = '...';

    try {
      const buf = new Array(MAX_SEQ_LEN).fill(PAD_IDX);
      prompt.forEach((tok, i) => buf[i] = tok);
      let cur = prompt.length;
      let done = false;
      const vocabSize = CHARS.length;

      while (!done && cur < MAX_SEQ_LEN) {
        const inputTensor = new ort.Tensor('int64', BigInt64Array.from(buf.map(BigInt)), [1, MAX_SEQ_LEN]);
        const results = await session.run({ input_ids: inputTensor });
        const logits = results[session.outputNames[0]].data;
        const off = (cur - 1) * vocabSize;
        let maxVal = -Infinity, nextTok = 0;
        for (let v = 0; v < vocabSize; v++) {
          const val = logits[off + v];
          if (val > maxVal) { maxVal = val; nextTok = v; }
        }
        buf[cur] = nextTok;
        if (nextTok === EOS_IDX) done = true;
        cur++;
      }

      if (!done) warnings.push(`Generation reached the ${MAX_SEQ_LEN}-token limit without an <EOS>. The output may be truncated.`);

      const raw = buf.slice(prompt.length, cur - (done ? 1 : 0))
        .map(idx => IDX_TO_CHAR[idx] ?? '').join('').trim();

      // Show the raw model output, never a tidied version of it
      const outParsed = parseTerms(raw);
      if (outParsed.error) {
        outputEl.textContent = raw || '(empty)';
        warnings.push('The model output is not a well-formed polynomial, shown as-is.');
      } else {
        renderMath(outputEl, "f'(x) = " + toLatex(raw), raw);
        const simp = simplify(outParsed.terms);
        if (simp !== raw) {
          extraEl.textContent = '';
          const span = document.createElement('span');
          extraEl.append('Combined like terms: ');
          renderMath(span, toLatex(simp), simp);
          extraEl.appendChild(span);
        }
      }
      $id('status').textContent = done ? 'Inference complete.' : 'Inference stopped at the length limit.';
      showWarn(warnings, false);
    } catch (e) {
      $id('status').textContent = 'Error during inference.';
      outputEl.textContent = e.message;
    } finally {
      setBusy(false);
    }
  }

  $id('runBtn').addEventListener('click', runInference);
  $id('expr').addEventListener('input', renderInputPreview);
  $id('expr').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); runInference(); }
  });

  // Deferred KaTeX scripts have run by DOMContentLoaded: render the demo preview and the article math
  window.addEventListener('DOMContentLoaded', function () {
    renderInputPreview();
    if (window.renderMathInElement) {
      renderMathInElement(document.querySelector('main'), {
        delimiters: [{ left: '$', right: '$', display: false }],
        ignoredClasses: ['demo-box'],
        throwOnError: false
      });
    }
  });
  init();
