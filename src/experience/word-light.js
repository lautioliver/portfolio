// Paints the reading progress with the CSS Custom Highlight API: the words are ranges over the
// paragraphs, so the text stays whole for screen readers, selection and copying. The colours are
// ::highlight() rules in control-loop.css. Without the API the text is simply lit.

/** The words of some paragraphs, as ranges. A word may cross the edge of a key phrase. */
function wordsOf(paragraphs) {
  return paragraphs.flatMap((paragraph) => {
    const nodes = [];
    const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    for (let start = 0; walker.nextNode(); start += walker.currentNode.length) nodes.push({ node: walker.currentNode, start });
    const at = (offset, end) => {
      const { node, start } = nodes.findLast((n) => (end ? n.start < offset : n.start <= offset));
      return [node, offset - start];
    };
    return [...paragraph.textContent.matchAll(/\S+/g)].map((word) => {
      const range = new Range();
      range.setStart(...at(word.index));
      range.setEnd(...at(word.index + word[0].length, true));
      return range;
    });
  });
}

/** `texts` has the paragraphs of each step. */
export function createWordLight(texts) {
  if (!globalThis.CSS?.highlights) return { paint() {}, clear() {} };
  const steps = texts.map(wordsOf);
  const upcoming = new Highlight();
  const current = new Highlight();
  CSS.highlights.set("upcoming", upcoming);
  CSS.highlights.set("current", current);
  let painted = "";
  return {
    paint(progress) {
      const counts = steps.map((words, i) => (progress[i] < 1 ? Math.ceil(progress[i] * words.length) : words.length));
      const key = progress.map((light, i) => `${counts[i]}${light < 1}`).join();
      if (key === painted) return;
      painted = key;
      upcoming.clear();
      current.clear();
      steps.forEach((words, i) => {
        if (progress[i] >= 1) return;
        words.slice(counts[i]).forEach((word) => upcoming.add(word));
        if (counts[i]) current.add(words[counts[i] - 1]);
      });
    },
    clear() {
      CSS.highlights.delete("upcoming");
      CSS.highlights.delete("current");
    },
  };
}
