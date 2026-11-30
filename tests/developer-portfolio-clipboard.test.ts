import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyPortfolioText } from '../src/scripts/developer-portfolio-clipboard';

afterEach(() => vi.unstubAllGlobals());

describe('developer portfolio clipboard module', () => {
  it('copies text through the Clipboard API and notifies the UI', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const setTimeout = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('window', { setTimeout });

    const button = {
      isConnected: true,
      getAttribute: vi.fn(() => 'Salin tautan'),
      setAttribute: vi.fn(),
      classList: { add: vi.fn(), remove: vi.fn() },
    };
    const showToast = vi.fn();
    const showSound = vi.fn();

    await expect(copyPortfolioText('https://example.test', button, showToast, showSound)).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('https://example.test');
    expect(showToast).toHaveBeenCalledWith('TERSALIN');
    expect(button.classList.add).toHaveBeenCalledWith('copied');
    expect(button.setAttribute).toHaveBeenCalledWith('aria-label', 'Berhasil disalin');
    expect(setTimeout).toHaveBeenCalledOnce();
    expect(showSound).toHaveBeenCalledOnce();
  });

  it('fails cleanly if the Clipboard API and DOM fallback are unavailable', async () => {
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('document', undefined);
    const showToast = vi.fn();
    const showSound = vi.fn();

    await expect(copyPortfolioText('some text', null, showToast, showSound)).resolves.toBe(false);
    expect(showToast).toHaveBeenCalledWith('GAGAL MENYALIN');
    expect(showSound).not.toHaveBeenCalled();
  });

  it('does not try to copy empty input', async () => {
    const showToast = vi.fn();
    await expect(copyPortfolioText('', null, showToast, vi.fn())).resolves.toBe(false);
    expect(showToast).not.toHaveBeenCalled();
  });
});
