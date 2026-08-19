const express = require('express');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const { supabase, signOutWithToken } = require('./supabaseClient');
const { requireAuth } = require('./middleware/requireAuth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

/**
 * @openapi
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 * /auth/signup:
 *   post:
 *     summary: Create a new user account
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: test@example.com }
 *               password: { type: string, example: password123 }
 *     responses:
 *       201: { description: Account created }
 *       400: { description: Missing email or password, or Supabase rejected the signup }
 * /auth/login:
 *   post:
 *     summary: Authenticate and receive a JWT
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: test@example.com }
 *               password: { type: string, example: password123 }
 *     responses:
 *       200: { description: Returns access_token and refresh_token }
 *       400: { description: Missing email or password }
 *       401: { description: Invalid login credentials }
 * /auth/logout:
 *   post:
 *     summary: End the current session
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204: { description: Logged out }
 *       401: { description: Missing, malformed, or invalid token }
 * /public/info:
 *   get:
 *     summary: Public, unauthenticated info
 *     responses:
 *       200: { description: A public welcome message }
 * /protected/profile:
 *   get:
 *     summary: Read the logged-in user's own profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: id, email, and created_at for the verified user }
 *       401: { description: Missing, malformed, or invalid/expired token }
 * /protected/dashboard:
 *   get:
 *     summary: A second protected route, guarded by the same middleware
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: A personalized welcome message }
 *       401: { description: Missing, malformed, or invalid/expired token }
 */
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Auth Practice API',
      version: '1.0',
      description: 'A Supabase-backed authentication API: sign up, log in, log out, and protected routes guarded by a reusable bearer-token middleware.'
    },
    servers: [{ url: `http://localhost:${PORT}` }]
  },
  apis: [__filename]
};

const openapiDocument = swaggerJsdoc(swaggerOptions);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

app.post('/auth/signup', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(201).json({ user: data.user });
  } catch (err) {
    next(err);
  }
});

app.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      return res.status(401).json({ error: 'Invalid login credentials' });
    }

    res.status(200).json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: data.user
    });
  } catch (err) {
    next(err);
  }
});

app.get('/public/info', (req, res) => {
  res.status(200).json({ message: 'Welcome stranger! This info is public.' });
});

// The middleware below verifies the token and attaches req.user — the
// route body only runs once a valid user is confirmed.
app.get('/protected/profile', requireAuth, (req, res) => {
  const { id, email, created_at } = req.user;
  res.status(200).json({ id, email, created_at });
});

// Second protected route, proving the middleware is reusable with no new
// auth code — it rejects bad tokens and permits valid ones automatically.
app.get('/protected/dashboard', requireAuth, (req, res) => {
  res.status(200).json({ message: `Welcome to your dashboard, ${req.user.email}.` });
});

app.post('/auth/logout', requireAuth, async (req, res, next) => {
  try {
    const { error } = await signOutWithToken(req.token);

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

app.listen(PORT, () => {
  console.log(`Server running and connected to Supabase (port ${PORT})`);
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});
