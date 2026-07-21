import { AppController } from './app.controller';
import { AppService } from './app.service';

test('returns a healthy API status', () => {
  expect(new AppController(new AppService()).health()).toEqual({ status: 'ok' });
});
