// Entry point: build the deck from the ordered section list.
import { Deck } from './deck/deck.js';
import sections from '../sections/index.js';
import { warmUpStage2 } from './simulations/shared-runs.js';

new Deck({
  stage: document.getElementById('stage'),
  outline: document.getElementById('outline'),
  sections,
});

// Start the heavy Stage 2 computation (packing + X0) in a worker right away,
// so the ALNS slides are ready by the time they are shown.
warmUpStage2();
