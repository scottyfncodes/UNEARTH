import { useUi } from './Overlays';

/**
 * What CK noticed, in words, set under the picture like a line in a picture
 * book. It never sits on top of the scene it is describing.
 */
export function Caption() {
  const { caption } = useUi();
  return (
    <div className="caption" role="status">
      {caption ? (
        <p key={caption} className={caption.length > 140 ? 'caption__long' : undefined}>
          {caption}
        </p>
      ) : null}
    </div>
  );
}
