// Slide order. One import per outline item; folders mirror the numbering.
import cover from './00-cover.js';
import background from './01-background.js';
import researchGap from './02-research-gap.js';
import problemFormulation from './03-problem-formulation.js';
import twoStage from './04-two-stage-formulation.js';
import researchQuestions from './05-research-question.js';
import purpose from './06-purpose-objective.js';
import researchFlow from './07-research-flow.js';

import method from './08-research-method/index.js';
import ep from './08-research-method/8.1-ep/index.js';
import ffd, { comparison as ffdComparison } from './08-research-method/8.1-ep/8.1.1-first-fit-decreasing/index.js';
import wall from './08-research-method/8.1-ep/8.1.1-first-fit-decreasing/8.1.1.1-wall-building.js';
import layer from './08-research-method/8.1-ep/8.1.1-first-fit-decreasing/8.1.1.2-layer-building.js';
import column from './08-research-method/8.1-ep/8.1.1-first-fit-decreasing/8.1.1.3-column-building.js';
import bestFit from './08-research-method/8.1-ep/8.1.2-best-fit/index.js';
import bestFitSim from './08-research-method/8.1-ep/8.1.2-best-fit/8.1.2.1-best-fit.js';

import alns from './08-research-method/8.2-alns/index.js';
import initialSolution from './08-research-method/8.2-alns/8.2.1-initial-solution/index.js';
import operators from './08-research-method/8.2-alns/8.2.2-destroy-repair-operators.js';
import roulette from './08-research-method/8.2-alns/8.2.3-roulette-wheel.js';
import destroyRepair from './08-research-method/8.2-alns/8.2.4-destroy-repair.js';
import eligibility from './08-research-method/8.2-alns/8.2.5-check-eligibility.js';
import evaluation from './08-research-method/8.2-alns/8.2.6-evaluation.js';
import weights from './08-research-method/8.2-alns/8.2.7-adaptive-weight.js';

import testPlan from './09-test-plan.js';
import schedule from './10-schedule.js';
import closing from './11-closing.js';

export default [
  cover,
  background,
  researchGap,
  problemFormulation,
  twoStage,
  researchQuestions,
  purpose,
  researchFlow,
  method,
  ep,
  ffd, wall, layer, column, ffdComparison,
  bestFit, bestFitSim,
  alns,
  initialSolution,
  operators, roulette, destroyRepair, eligibility, evaluation, weights,
  testPlan,
  schedule,
  closing,
];
