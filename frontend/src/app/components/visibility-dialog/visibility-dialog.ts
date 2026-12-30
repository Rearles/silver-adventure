import { Component, computed, inject } from '@angular/core';
import { type Audience, parentageAudience } from '../../models/audience';
import { LoreDataService } from '../../services/lore-data.service';
import { TimelineDataService } from '../../services/timeline-data.service';
import { TreeDataService } from '../../services/tree-data.service';
import { VisibilityDialogService } from '../../services/visibility-dialog.service';
import { Modal } from '../modal/modal';
import { VisibilityPicker } from '../visibility-picker/visibility-picker';

/** Opened by the eye and lock buttons. Changes apply straight away, like the rest of the page. */
@Component({
  selector: 'app-visibility-dialog',
  imports: [Modal, VisibilityPicker],
  templateUrl: './visibility-dialog.html',
  styleUrl: './visibility-dialog.scss',
})
export class VisibilityDialog {
  private readonly treeData = inject(TreeDataService);
  private readonly timelineData = inject(TimelineDataService);
  private readonly loreData = inject(LoreDataService);
  private readonly dialog = inject(VisibilityDialogService);

  readonly subject = computed<{ name: string; legend: string; audience: Audience } | null>(() => {
    const target = this.dialog.target();
    if (target === null) return null;
    if (target.kind === 'event') {
      const event = this.timelineData.eventById(target.id);
      return event === undefined ? null : { name: event.title, legend: 'Who sees this event', audience: event };
    }
    if (target.kind === 'lore') {
      const doc = this.loreData.docById(target.id);
      return doc === undefined ? null : { name: doc.title, legend: 'Who sees this page', audience: doc };
    }
    const person = this.treeData.personById(target.id);
    if (person === undefined) return null;
    return target.kind === 'person'
      ? { name: person.name, legend: 'Who sees this person', audience: person }
      : { name: person.name, legend: 'Who sees their parents', audience: parentageAudience(person) };
  });

  onChange(audience: Audience): void {
    const target = this.dialog.target();
    if (target === null) return;
    if (target.kind === 'person') this.treeData.setAudience(target.id, audience);
    if (target.kind === 'parents') this.treeData.setParentageAudience(target.id, audience);
    if (target.kind === 'event') this.timelineData.setAudience(target.id, audience);
    if (target.kind === 'lore') this.loreData.setAudience(target.id, audience);
  }

  onClose(): void {
    this.dialog.close();
  }
}
