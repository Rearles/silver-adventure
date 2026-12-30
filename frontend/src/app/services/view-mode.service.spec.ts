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

  it('jumpToHouse replaces the whole selection, clearing any selected nations', () => {
    viewMode.jumpToNation('NationC');
    viewMode.jumpToHouse('HouseD');

    expect(viewMode.filter()).toEqual({ nations: [], houses: ['HouseD'] });
  });

  it('jumpToNation(null) and jumpToHouse(null) both fully clear the filter', () => {
    viewMode.jumpToNation('NationC');
    viewMode.toggleHouse('HouseD');
    viewMode.jumpToNation(null);
    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });

    viewMode.jumpToNation('NationC');
    viewMode.toggleHouse('HouseD');
    viewMode.jumpToHouse(null);
    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });
  });

  it('toggleNation adds to the current selection without clearing houses — this is "combine"', () => {
    viewMode.jumpToHouse('HouseD');
    viewMode.toggleNation('NationC');

    expect(viewMode.filter()).toEqual({ nations: ['NationC'], houses: ['HouseD'] });
  });

  it('toggleNation/toggleHouse can build a multi-nation, multi-house combined selection', () => {
    viewMode.toggleNation('NationC');
    viewMode.toggleNation('NationD');
    viewMode.toggleHouse('HouseD');
    viewMode.toggleHouse('HouseE');

    expect(viewMode.filter()).toEqual({
      nations: ['NationC', 'NationD'],
      houses: ['HouseD', 'HouseE'],
    });
  });

  it('toggling an already-selected nation removes it again', () => {
    viewMode.toggleNation('NationC');
    viewMode.toggleNation('NationC');

    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });
  });

  it('clearFilter resets both nations and houses', () => {
    viewMode.toggleNation('NationC');
    viewMode.toggleHouse('HouseD');
    viewMode.clearFilter();

    expect(viewMode.filter()).toEqual({ nations: [], houses: [] });
  });
});
