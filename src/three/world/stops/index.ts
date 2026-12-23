import { Border } from './border';
import { Building } from './building';
import { Intro } from './intro';
import { Next } from './next';
import { Paper } from './paper';
import { Question } from './question';
import { Roots } from './roots';
import { Teaching } from './teaching';

/** One per chapter, by the chapter's id. */
export const STOPS = {
  intro: Intro,
  roots: Roots,
  border: Border,
  paper: Paper,
  question: Question,
  teaching: Teaching,
  building: Building,
  next: Next,
};
