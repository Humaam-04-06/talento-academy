import { Mentor } from '../../models/Mentor.model';

export async function listPublicMentors() {
  return Mentor.find().sort({ name: 1 });
}
