import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SeldonImage from './SeldonImage';
import { AspectRatio } from './types';
import { runCommonTests } from '../../utils/testUtils';
import { px } from '../../utils';

describe('SeldonImage', () => {
  runCommonTests(SeldonImage, 'SeldonImage');

  it('renders with default props', () => {
    render(<SeldonImage src="test-image.jpg" alt="" />);
    const image = screen.getByTestId(`seldon-image-img`);

    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'test-image.jpg');
  });

  it('renders fetchPriority as the fetchpriority attribute without React warnings', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<SeldonImage src="test-image.jpg" alt="" fetchPriority="high" />);

    expect(screen.getByTestId('seldon-image-img')).toHaveAttribute('fetchpriority', 'high');
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('applies aspect ratio class correctly', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="" aspectRatio={AspectRatio.Landscape} />);
    expect(container.firstChild).toHaveClass(`${px}-seldon-image--aspect-ratio-16-9`);
  });

  it('applies 3/4 aspect ratio class correctly', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="" aspectRatio={AspectRatio.Portrait} />);
    expect(container.firstChild).toHaveClass(`${px}-seldon-image--aspect-ratio-3-4`);
  });

  it('applies 1/1 aspect ratio class correctly', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="" aspectRatio={AspectRatio.Square} />);
    expect(container.firstChild).toHaveClass(`${px}-seldon-image--aspect-ratio-1-1`);
  });

  it('does not apply an aspect ratio class when aspectRatio is None', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="" aspectRatio={AspectRatio.None} />);
    expect(container.firstChild).not.toHaveClass(`${px}-seldon-image--aspect-ratio-none`);
  });

  it('does not apply the constrain-to-height class by default', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="" aspectRatio={AspectRatio.Square} />);
    expect(container.firstChild).not.toHaveClass(`${px}-seldon-image--constrain-to-height`);
  });

  it('applies the constrain-to-height class when constrainToParentHeight is true', () => {
    const { container } = render(
      <SeldonImage src="test-image.jpg" alt="" aspectRatio={AspectRatio.Square} constrainToParentHeight />,
    );
    expect(container.firstChild).toHaveClass(`${px}-seldon-image--constrain-to-height`);
  });

  it('applies object fit class correctly', () => {
    render(<SeldonImage src="test-image.jpg" alt="" objectFit="cover" />);
    const image = screen.getByTestId(`seldon-image-img`);
    expect(image).toHaveClass(`${px}-seldon-image-img--object-fit-cover`);
  });

  it('renders blur background when hasBlurBackground is true', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="" hasBlurBackground />);
    expect(container.querySelector(`.${px}-seldon-image-blur`)).toBeInTheDocument();
  });

  it('applies custom image className and style', () => {
    render(
      <SeldonImage src="test-image.jpg" alt="" imageClassName="custom-class" imageStyle={{ borderRadius: '50%' }} />,
    );
    const image = screen.getByTestId(`seldon-image-img`);
    expect(image).toHaveClass('custom-class');
    expect(image).toHaveStyle({ borderRadius: '50%' });
  });

  it('sets loading state to error when image is invalid', async () => {
    render(<SeldonImage src="broken" alt="" />);
    const image = screen.getByTestId(`seldon-image-img`);
    await waitFor(() => {
      fireEvent.error(image);
      const imgs = screen.getAllByRole('img');
      const errorPlaceholder = imgs.find((img) => img.getAttribute('aria-label') === 'Error loading image');
      expect(errorPlaceholder).toBeInTheDocument();
    });
  });

  it('renders ImageUnavailable icon when imageBlocked is true', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="Blocked Image" imageBlocked />);
    const errorDiv = container.querySelector(`.${px}-seldon-image--error`);
    expect(errorDiv).toBeInTheDocument();
    const image = screen.getByTestId('seldon-image-img');
    expect(image).toHaveClass(`${px}-seldon-image-img--hidden`);
  });

  it('hides image when imageBlocked is true', () => {
    render(<SeldonImage src="test-image.jpg" alt="Blocked Image" imageBlocked />);
    const image = screen.getByTestId('seldon-image-img');
    expect(image).toHaveClass(`${px}-seldon-image-img--hidden`);
  });

  it('applies error-image class when imageBlocked is true', () => {
    const { container } = render(<SeldonImage src="test-image.jpg" alt="Blocked Image" imageBlocked />);
    expect(container.firstChild).toHaveClass(`${px}-seldon-image--error-image`);
  });

  it('hides blur background when imageBlocked is true', () => {
    const { container } = render(
      <SeldonImage src="test-image.jpg" alt="Blocked Image" hasBlurBackground imageBlocked />,
    );
    const blur = container.querySelector(`.${px}-seldon-image-blur`);
    expect(blur).toHaveClass(`${px}-seldon-image-blur--hidden`);
  });

  describe('image state from the real <img>', () => {
    // jsdom has no decode(), so define it; `decodes` says whether the browser could decode the image.
    const setImageState = (state: { complete: boolean; decodes: boolean }) => {
      vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(state.complete);
      Object.defineProperty(HTMLImageElement.prototype, 'decode', {
        configurable: true,
        value: () => (state.decodes ? Promise.resolve() : Promise.reject(new Error('EncodingError'))),
      });
    };

    afterEach(() => {
      vi.restoreAllMocks();
      Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
    });

    // Why: an off-screen lazy image must not download until it nears the viewport.
    // A detached probe <img> ignores loading="lazy" and downloads straight away.
    it('does not create a detached <img> on a client mount, so lazy images stay lazy', () => {
      const created: HTMLElement[] = [];
      const createElement = document.createElement.bind(document);
      vi.spyOn(document, 'createElement').mockImplementation(((tag: string, options?: ElementCreationOptions) => {
        const element = createElement(tag, options);
        created.push(element);
        return element;
      }) as typeof document.createElement);

      render(<SeldonImage src="lazy.jpg" alt="" loading="lazy" />);

      const detachedImages = created.filter((element) => element.tagName === 'IMG' && !element.isConnected);
      expect(detachedImages).toHaveLength(0);
    });

    // Why: a server-rendered image can fail before hydration, so React never sees onError.
    // Without this check a removed image would never show the error state.
    it('shows the error state when the image already failed before mount', async () => {
      setImageState({ complete: true, decodes: false });
      const { container } = render(<SeldonImage src="removed.jpg" alt="" />);

      await waitFor(() => {
        expect(container.firstChild).toHaveClass(`${px}-seldon-image--error-image`);
      });
    });

    it('is loaded when the image already finished loading before mount', async () => {
      setImageState({ complete: true, decodes: true });
      const { container } = render(<SeldonImage src="cached.jpg" alt="" hasBlurBackground />);

      await waitFor(() => {
        expect(container.querySelector(`.${px}-seldon-image-blur`)).not.toHaveClass(`${px}-seldon-image-blur--hidden`);
      });
    });

    // Why: Chromium and WebKit report naturalWidth 0 for a loaded 1px image with srcset width
    // descriptors (the e2e suite's 1x1 GIF), so naturalWidth alone showed it as broken.
    it('treats a decodable image as loaded even when naturalWidth is 0', async () => {
      setImageState({ complete: true, decodes: true });
      vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);
      const { container } = render(
        <SeldonImage src="pixel.gif" alt="" srcSet="pixel.gif 640w" sizes="601px" hasBlurBackground />,
      );

      await waitFor(() => {
        expect(container.querySelector(`.${px}-seldon-image-blur`)).not.toHaveClass(`${px}-seldon-image-blur--hidden`);
      });
      expect(container.firstChild).not.toHaveClass(`${px}-seldon-image--error-image`);
    });

    // Why: a lazy image below the fold has not started loading, so it is not loaded yet.
    it('stays in the loading state until a lazy image reports load', async () => {
      setImageState({ complete: false, decodes: false });
      const { container } = render(<SeldonImage src="below-fold.jpg" alt="" loading="lazy" hasBlurBackground />);
      const blur = container.querySelector(`.${px}-seldon-image-blur`);

      expect(blur).toHaveClass(`${px}-seldon-image-blur--hidden`);
      // The blur is also hidden in the error state, so rule that out: a lazy image that has not
      // started loading must not be shown as broken.
      expect(container.firstChild).not.toHaveClass(`${px}-seldon-image--error-image`);

      fireEvent.load(screen.getByTestId('seldon-image-img'));

      await waitFor(() => {
        expect(blur).not.toHaveClass(`${px}-seldon-image-blur--hidden`);
      });
    });
  });
});
