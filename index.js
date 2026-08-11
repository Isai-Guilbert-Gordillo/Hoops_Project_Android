import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// Rescate de un solo uso: repone el rol ADMIN cuando no queda ningun admin
// para hacerlo desde el panel. Sin BOOTSTRAP_SECRET en el entorno responde 404,
// asi que dejarlo en el codigo no abre nada.
app.post('/api/admin/bootstrap', async (req, res) => {
    const secreto = process.env.BOOTSTRAP_SECRET;
    if (!secreto || req.body.secret !== secreto) {
        return res.status(404).json({ error: 'Recurso no encontrado' });
    }
    const user = await prisma.user.update({
        where: { email: req.body.email },
        data: { role: 'ADMIN' },
        select: { email: true, role: true }
    });
    res.json(user);
});
