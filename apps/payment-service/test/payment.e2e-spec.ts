import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { PaymentServiceModule } from '../src/payment-service.module';

describe('PaymentController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [PaymentServiceModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/payments (POST) - should create a payment', () => {
    return request(app.getHttpServer())
      .post('/payments')
      .send({
        orderId: '123e4567-e89b-12d3-a456-426614174000',
        userId: 1,
        amount: 99.99,
        currency: 'USD',
        paymentMethod: 'credit_card',
      })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('paymentIntentId');
        expect(res.body.status).toBe('pending');
        expect(res.body.amount).toBe(99.99);
      });
  });

  it('/payments/gateway/health (GET) - should return gateway health', () => {
    return request(app.getHttpServer())
      .get('/payments/gateway/health')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('status');
        expect(res.body).toHaveProperty('latency');
        expect(res.body.status).toBe('healthy');
      });
  });
});
