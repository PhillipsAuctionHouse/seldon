import { forwardRef, memo } from 'react';
import { kebabCase } from 'change-case';

interface LogOutProps extends React.HTMLAttributes<SVGSVGElement> {
  color?: string;
  height?: number | string;
  width?: number | string;
  title?: string;
  titleId?: string;
}

const LogOut = memo(
  forwardRef<SVGSVGElement, LogOutProps>((inlineProps, ref) => {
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
          stroke={color}
          strokeWidth={2}
          d="M8 5H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4m13-7H8m8.5 5.5L21 12l-4.5-5.5"
        />
      </svg>
    );
  }),
);

export default LogOut;
