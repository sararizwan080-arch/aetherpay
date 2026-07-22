const { Client } = require('pg');

const client = new Client({
    connectionString: 'postgresql://postgres:password@127.0.0.1:5433/postgres'
});

console.log('Attempting to connect to default "postgres" db...');

client.connect()
    .then(() => {
        console.log('SUCCESS: Connected to database!');
        return client.query('SELECT NOW()');
    })
    .then((res) => {
        console.log('Query Result:', res.rows[0]);
        client.end();
    })
    .catch(err => {
        console.error('CONNECTION_ERROR:', err);
        client.end();
    });
