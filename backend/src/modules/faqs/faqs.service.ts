import { FAQ } from '../../models/FAQ.model';

export async function listPublicFaqs() {
  return FAQ.find().sort({ category: 1, createdAt: 1 });
}
