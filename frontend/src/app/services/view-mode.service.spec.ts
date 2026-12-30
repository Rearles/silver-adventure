import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ViewModeService } from './view-mode.service';

/**
 * Covers the click-to-jump / Ctrl-click-to-combine filter model added
 * alongside the multi-select `WorldFilter`. `FilterBar` itself is a thin
 * pass-through onto these methods (plain click → jumpTo*, Ctrl/Cmd-click →
 * toggle*) — the actual selection logic lives here, so that's what's tested
 * directly rather than via simulated DOM clicks with modifier keys.
 */
describe('ViewModeService filter', () => {
  let viewMode: ViewModeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    viewMode = TestBed.inject(ViewModeService);
  });

  it('starts unfiltered', () => {
    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });
  });

  it('jumpToNation replaces the whole selection, clearing any selected houses', () => {
    viewMode.jumpToHouse('HouseD');
    viewMode.jumpToNation('NationC');

    expect(viewMode.filter()).toEqual({ nations: ['NationC'], houses: [] });
  });

  it('narrows the chosen nations to one house, and back again', () => {
    viewMode.jumpToNation('NationC');
    viewMode.jumpToHouse('HouseD');
    expect(viewMode.filter()).toEqual({ nations: ['NationC'], houses: ['HouseD'] });

    viewMode.jumpToHouse(null);
    expect(viewMode.filter()).toEqual({ nations: ['NationC'], houses: [] });

    viewMode.jumpToHouse('HouseD');
    viewMode.jumpToNation(null);
    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });
  });

  it('combines nations, dropping houses that may no longer belong', () => {
    viewMode.jumpToNation('NationC');
    viewMode.jumpToHouse('HouseD');
    viewMode.toggleNation('NationD');
    expect(viewMode.filter()).toEqual({ nations: ['NationC', 'NationD'], houses: [] });

    viewMode.toggleHouse('HouseD');
    viewMode.toggleHouse('HouseE');
    expect(viewMode.filter().houses).toEqual(['HouseD', 'HouseE']);

    viewMode.toggleNation('NationC');
    expect(viewMode.filter()).toEqual({ nations: ['NationD'], houses: [] });
  });

  it('clearFilter resets both nations and houses', () => {
    viewMode.toggleNation('NationC');
    viewMode.toggleHouse('HouseD');
    viewMode.clearFilter();

    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });
  });
});
