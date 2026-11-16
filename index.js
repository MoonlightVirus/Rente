require('dotenv').config();
const express = require('express');
const path = require('path');
const hbs = require('hbs');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = process.env.PORT;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));
hbs.registerPartials(path.join(__dirname, 'views/partials'));


app.get('/', (req, res) => {
  res.render('landing/index');
});


app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});