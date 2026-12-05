import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { getSpriteStyle } from '../utils/sprite.utils';
import { SpriteDirective } from './sprite.directive';

@Component({
  imports: [SpriteDirective],
  template: '<img appSprite="Character_Isaac" folder="characters" alt="Isaac" />'
})
class HostComponent {}

describe('SpriteDirective', () => {
  it('shows the icon as the background of the img', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    const expected = getSpriteStyle('characters', 'Character_Isaac')!;

    expect(img.getAttribute('src')).toMatch(/^data:image\/gif/);
    expect(img.style.backgroundImage).toContain('/assets/sprites/characters.webp');
    expect(img.style.backgroundPosition).toBe(expected.position);
    expect(img.alt).toBe('Isaac');
  });
});
