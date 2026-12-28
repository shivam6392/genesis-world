import {expect, it, vi} from 'vitest';
import {handlePlanetKey} from './planetKeys';

function setup() {
  const view = {rotate: vi.fn(), zoom: vi.fn(), reset: vi.fn()};
  const press = (key: string, modifiers = {}) =>
    handlePlanetKey({key, altKey:false, ctrlKey:false, metaKey:false, ...modifiers}, view);
  return {view, press};
}

it('turns in both axes and restores the starting view', () => {
  const {view, press} = setup();
  for (const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home']) {
    expect(press(key)).toBe(true);
  }
  expect(view.rotate.mock.calls).toEqual([[-0.1,0],[0.1,0],[0,-0.1],[0,0.1]]);
  expect(view.reset).toHaveBeenCalledOnce();
});

it('supports both forms of the plus key and minus', () => {
  const {view, press} = setup();
  for (const key of ['+', '=', '-']) expect(press(key)).toBe(true);
  expect(view.zoom.mock.calls).toEqual([[-0.3],[-0.3],[0.3]]);
});

it('leaves focus navigation, history and browser zoom alone', () => {
  const {view, press} = setup();
  expect(press('Tab')).toBe(false);
  expect(press('ArrowLeft', {altKey:true})).toBe(false);
  expect(press('+', {ctrlKey:true})).toBe(false);
  expect(press('-', {metaKey:true})).toBe(false);
  expect(view.rotate).not.toHaveBeenCalled();
  expect(view.zoom).not.toHaveBeenCalled();
});
