import { forwardRef, memo } from 'react';
import { kebabCase } from 'change-case';

interface ClosedCaptionsActiveProps extends React.HTMLAttributes<SVGSVGElement> {
  color?: string;
  height?: number | string;
  width?: number | string;
  title?: string;
  titleId?: string;
}

const ClosedCaptionsActive = memo(
  forwardRef<SVGSVGElement, ClosedCaptionsActiveProps>((inlineProps, ref) => {
    const { color, height, width, title, titleId: propsTitleId } = inlineProps;
    const titleId = propsTitleId || kebabCase(title || '');
    const hasAccessibleName = Boolean(title || inlineProps['aria-label']);
    const props = hasAccessibleName
      ? inlineProps
      : {
          ...inlineProps,
          'aria-hidden': true,
          role: 'presentation',
        };

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        height={height}
        width={width}
        role="img"
        ref={ref}
        aria-labelledby={titleId}
        {...props}
      >
        {title ? <title id={titleId}>{title}</title> : null}
        <path
          fill={color}
          fillRule="evenodd"
          d="M2 6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zm5.553 10.644a5.2 5.2 0 0 1-1.812-.312 4.282 4.282 0 0 1-2.4-2.292 4.4 4.4 0 0 1-.336-1.74q0-.948.336-1.74.348-.792.96-1.38.624-.588 1.452-.9a4.9 4.9 0 0 1 1.812-.324q1.092 0 1.968.384a3.8 3.8 0 0 1 1.488 1.104l-1.248 1.152a2.85 2.85 0 0 0-.96-.732 2.64 2.64 0 0 0-1.152-.252q-.588 0-1.08.192a2.45 2.45 0 0 0-.852.552q-.36.36-.564.852a3 3 0 0 0-.192 1.092q0 .6.192 1.092.204.492.564.852t.852.552 1.08.192q.624 0 1.152-.24a2.9 2.9 0 0 0 .96-.756l1.248 1.152q-.6.732-1.488 1.116-.876.384-1.98.384m10.125 0a5.2 5.2 0 0 1-1.812-.312 4.282 4.282 0 0 1-2.4-2.292 4.4 4.4 0 0 1-.336-1.74q0-.948.336-1.74.348-.792.96-1.38.624-.588 1.452-.9a4.9 4.9 0 0 1 1.812-.324q1.092 0 1.968.384a3.8 3.8 0 0 1 1.488 1.104l-1.248 1.152a2.85 2.85 0 0 0-.96-.732 2.64 2.64 0 0 0-1.152-.252q-.588 0-1.08.192a2.45 2.45 0 0 0-.852.552q-.36.36-.564.852a3 3 0 0 0-.192 1.092q0 .6.192 1.092.204.492.564.852t.852.552 1.08.192q.624 0 1.152-.24a2.9 2.9 0 0 0 .96-.756l1.248 1.152q-.6.732-1.488 1.116-.876.384-1.98.384"
          clipRule="evenodd"
        />
      </svg>
    );
  }),
);

export default ClosedCaptionsActive;
