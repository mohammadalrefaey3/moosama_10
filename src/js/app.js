import { loadSubjects } from './subjects.js';
import { initWizard } from './wizard.js';
import { initLogControls } from './logs.js';
import { beginSession, initSessionControls } from './session.js';
import { initModal } from './modal.js';
import { initAnswerBank } from './answerBank.js';

async function bootstrap() {
  await loadSubjects();
  initLogControls();
  initSessionControls();
  initModal();
  await initAnswerBank();

  initWizard({
    onReadySubmit: (state) => {
      beginSession(state);
    }
  });
}

bootstrap();
