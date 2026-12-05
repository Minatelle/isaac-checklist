import { Directive, computed, input } from '@angular/core';

import { getSpriteStyle } from '../utils/sprite.utils';

const BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Shows an icon from a sprite sheet while staying a real `<img>`, so alt text and sizing keep working. */
@Directive({
  selector: 'img[appSprite]',
  host: {
    src: BLANK_IMAGE,
    '[style.background-image]': 'style()?.image',
    '[style.background-size]': 'style()?.size',
    '[style.background-position]': 'style()?.position',
    '[style.aspect-ratio]': 'style()?.aspectRatio',
    '[style.background-repeat]': '"no-repeat"'
  }
})
export class SpriteDirective {
  readonly appSprite = input.required<string>();
  readonly folder = input.required<string>();

  protected readonly style = computed(() => getSpriteStyle(this.folder(), this.appSprite()));
}
