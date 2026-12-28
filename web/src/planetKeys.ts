type Shortcut = Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>;

export type ViewControls = {
  rotate: (horizontal: number, vertical: number) => void;
  zoom: (by: number) => void;
  reset: () => void;
};

export function handlePlanetKey(event: Shortcut, view: ViewControls) {
  if (event.altKey || event.ctrlKey || event.metaKey) return false;
  switch (event.key) {
    case 'ArrowLeft': view.rotate(-0.1, 0); break;
    case 'ArrowRight': view.rotate(0.1, 0); break;
    case 'ArrowUp': view.rotate(0, -0.1); break;
    case 'ArrowDown': view.rotate(0, 0.1); break;
    case '+':
    case '=': view.zoom(-0.3); break;
    case '-': view.zoom(0.3); break;
    case 'Home': view.reset(); break;
    default: return false;
  }
  return true;
}
