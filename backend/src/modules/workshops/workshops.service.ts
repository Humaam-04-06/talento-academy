import { Workshop } from '../../models/Workshop.model';

export async function listPublicWorkshops() {
  return Workshop.find({ isPublished: true })
    .populate('mentor', 'name expertise availability')
    .sort({ 'schedule.startDate': 1, createdAt: -1 });
}
