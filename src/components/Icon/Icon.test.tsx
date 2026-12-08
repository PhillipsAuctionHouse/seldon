import Icon from './Icon';
import { render } from '@testing-library/react';

const vars = vi.hoisted(() => '$black-100: #000000;\n$test-color: #FF0000;\n');
vi.mock('~scss/_vars.scss?raw', () => ({ default: vars }));

describe('Icon', () => {
  it('should render the icon', () => {
    const { getByTestId } = render(<Icon icon="Account" />);
    expect(getByTestId('icon-account')).toBeInTheDocument();
  });

  it('should render the icon with the proper test id', () => {
    const { getByTestId } = render(<Icon icon="Calendar" />);
    expect(getByTestId('icon-calendar')).toBeInTheDocument();
  });

  it('should render Copy and Copied by name, so a copy button can swap one for the other', () => {
    const { getByTestId } = render(
      <>
        <Icon icon="Copy" />
        <Icon icon="Copied" />
      </>,
    );
    expect(getByTestId('icon-copy')).toBeInTheDocument();
    expect(getByTestId('icon-copied')).toBeInTheDocument();
  });

  it.each([
    ['Accessible', 'icon-accessible'],
    ['ClosedCaptionsActive', 'icon-closed-captions-active'],
    ['ClosedCaptionsInactive', 'icon-closed-captions-inactive'],
    ['LoadingSpinner', 'icon-loading-spinner'],
    ['LogOut', 'icon-log-out'],
    ['Overflow', 'icon-overflow'],
    ['SuccessCircled', 'icon-success-circled'],
    ['Wide', 'icon-wide'],
  ] as const)('should render the Design System Foundations icon %s by name', (icon, testId) => {
    const { getByTestId } = render(<Icon icon={icon} />);
    expect(getByTestId(testId)).toBeInTheDocument();
  });

  it('should draw ClosedCaptionsActive entirely in the given color, so the letters still show when inverted', () => {
    const { getByTestId } = render(<Icon icon="ClosedCaptionsActive" color="$test-color" />);
    const fills = [...getByTestId('icon-closed-captions-active').querySelectorAll('svg *[fill]')].map((shape) =>
      shape.getAttribute('fill'),
    );
    expect(fills).toEqual(['#FF0000']);
  });

  it('should apply correct height and width styles based on props', () => {
    const { getByTestId } = render(<Icon icon="Account" height={32} width={32} color="$black-100" />);
    const icon = getByTestId('icon-account');
    expect(icon).toHaveAttribute('height', '32');
    expect(icon).toHaveAttribute('width', '32');
  });

  it('should apply correct color style based on prop', () => {
    const { getByTestId } = render(<Icon icon="Account" height={32} width={32} color="$test-color" />);
    const icon = getByTestId('icon-account');
    expect(icon).toHaveAttribute('color', '#FF0000');
  });

  it('should apply default color if color prop is not found in vars', () => {
    const { getByTestId } = render(<Icon icon="Account" height={32} width={32} color="$fake-color" />);
    const icon = getByTestId('icon-account');
    expect(icon).toHaveAttribute('color', '#000000');
  });

  it('should apply currentColor if passed in as color prop', () => {
    const { getByTestId } = render(<Icon icon="Account" height={32} width={32} color="currentColor" />);
    const icon = getByTestId('icon-account');
    expect(icon).toHaveAttribute('color', 'currentColor');
  });

  it('should return null if icon does not exist', () => {
    // @ts-expect-error icon prop must match existing icon names
    const { container } = render(<Icon icon="FakeIcon" />);
    expect(container.firstChild).toBeNull();
  });
});
