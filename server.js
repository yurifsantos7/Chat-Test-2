const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static(__dirname));

// Lista para guardar os utilizadores conectados { id, name, avatar }
let users = {};

io.on('connection', (socket) => {
    console.log('Um utilizador conectou-se:', socket.id);

    // Quando o utilizador faz login com nome e avatar
    socket.on('user login', (userData) => {
        users[socket.id] = {
            id: socket.id,
            name: userData.name,
            avatar: userData.avatar || 'https://via.placeholder.com/40'
        };
        // Envia a lista atualizada de utilizadores para todos
        io.emit('update users', Object.values(users));
        
        // Mensagem de aviso que um novo utilizador entrou
        socket.broadcast.emit('chat message', {
            name: 'Sistema',
            text: `${userData.name} entrou no chat.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            system: true
        });
    });

    // Mensagem para o chat público (texto ou imagem)
    socket.on('chat message', (data) => {
        io.emit('chat message', {
            id: socket.id,
            name: data.name,
            avatar: data.avatar,
            text: data.text,
            image: data.image || null,
            time: data.time
        });
    });

    // Mensagem Privada (Direta) entre utilizadores
    socket.on('private message', (data) => {
        const targetSocketId = data.to;
        const privateData = {
            fromId: socket.id,
            fromName: data.fromName,
            avatar: data.avatar,
            text: data.text,
            image: data.image || null,
            time: data.time,
            isPrivate: true
        };
        // Envia para o destinatário e para o próprio remetente para sincronizar a tela
        socket.to(targetSocketId).emit('private message', privateData);
        socket.emit('private message', privateData);
    });

    socket.on('disconnect', () => {
        if (users[socket.id]) {
            const disconnectedUser = users[socket.id].name;
            delete users[socket.id];
            io.emit('update users', Object.values(users));
            io.broadcast.emit('chat message', {
                name: 'Sistema',
                text: `${disconnectedUser} saiu do chat.`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                system: true
            });
        }
        console.log('Um utilizador desconectou-se.');
    });
});

const PORT = 3000;
http.listen(PORT, () => {
    console.log(`Servidor a correr em http://localhost:${PORT}`);
});

