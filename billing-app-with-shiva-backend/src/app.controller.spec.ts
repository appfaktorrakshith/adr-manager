import { AppController } from './app.controller';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(() => {
    controller = new AppController();
  });

  it('ping returns { pong: true }', () => {
    expect(controller.ping()).toEqual({ pong: true });
  });
});
