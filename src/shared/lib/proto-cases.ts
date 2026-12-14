// Сценарий задаётся при запуске превью. Данные действуют до следующего выбора
// в Proto, а начальная панель открывается один раз за посещение сценария.
type HomeBlock = 'purchases' | 'payments';

let activeCase: string | undefined;
let initialCase: string | undefined;
const recovered = new Set<HomeBlock>();

export function setHomePreviewCase(mode: string | undefined) {
  activeCase = mode;
  initialCase = mode;
  recovered.clear();
}

export const getHomePreviewCase = () => activeCase;
export const getInitialHomePreviewCase = () => initialCase;
export function dismissInitialHomePreview() {
  initialCase = undefined;
}

export function getHomePreviewBlockState(block: HomeBlock) {
  if (activeCase === block + '_loading' || activeCase === 'both_loading') return 'loading';
  if (!recovered.has(block) && (activeCase === block + '_error' || activeCase === 'both_error')) return 'error';
  return undefined;
}

export function recoverHomePreviewBlock(block: HomeBlock) {
  if (getHomePreviewBlockState(block) === 'error') recovered.add(block);
}
