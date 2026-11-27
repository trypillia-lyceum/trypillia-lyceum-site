/** Перетворення тексту новини (Markdoc з Keystatic) на HTML. */
import Markdoc from '@markdoc/markdoc';

// Keystatic повертає вузол Markdoc; типи пакетів можуть трохи відрізнятися, тому приймаємо unknown.
export function renderMarkdoc(node: unknown) {
  const tree = Markdoc.transform(node as Parameters<typeof Markdoc.transform>[0], {
    nodes: {
      // Зовнішні посилання відкриваються безпечно
      link: {
        render: 'a',
        attributes: { href: { type: String }, title: { type: String } },
        transform(n, config) {
          const attrs = n.transformAttributes(config) as Record<string, string>;
          const ext = /^https?:\/\//.test(attrs.href ?? '');
          return new Markdoc.Tag('a', ext ? { ...attrs, rel: 'noopener' } : attrs, n.transformChildren(config));
        },
      },
    },
  });
  // Корінь документа Markdoc рендериться як <article>; сторінка вже має свій <article>, тож беремо лише вміст.
  if (Markdoc.Tag.isTag(tree)) return tree.children.map((c) => Markdoc.renderers.html(c)).join('');
  return Markdoc.renderers.html(tree);
}
