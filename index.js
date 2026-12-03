const dotenv = require(`dotenv`);
const express = require(`express`);
const bodyParser = require(`body-parser`);
const fs = require(`fs`);
const hbs = require(`hbs`);
const session = require(`express-session`);
const mongoose = require(`mongoose`);
const { MongoStore } = require('connect-mongo');

const database = require('./models/db.js');
const routes = require('./routes/routes.js');

const app = express();

// Necessary setups so HTML forms can submit data to the Express server
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(`public`));

app.set(`view engine`, `hbs`);

// Register all partials 
hbs.registerPartials(__dirname + '/views/partials');

// Helper to format numbers to a fixed number of dec
hbs.registerHelper('toFixed', function (value, decimals) {
    const num = Number(value);
    if (isNaN(num)) return value;
    return num.toFixed(decimals || 1);
});

// Helper for equality checks in templates
function equalityHelper(a, b) {
    return a === b;
}
hbs.registerHelper('equality-stuff', equalityHelper);
hbs.registerHelper('equalityStuff', equalityHelper);
hbs.registerHelper('isSelected', function (a, b) {
    return a === b ? 'selected' : '';
});


dotenv.config();
port = process.env.PORT;

// MongoDB connection (via models/db.js)
// If the connection is successful, the Express server will start listening for requests. If not, an error will be logged.
database.connect()
    .then(function () {
        console.log(`MongoDB connected`);

        // If mongoose connection is successful, starts express server and sessions
        app.use(session({
            secret: process.env.SECRET,
            resave: false,
            saveUninitialized: false,
            name: 'rente.sid',
            store: MongoStore.create({client: mongoose.connection.getClient()}),
            cookie: {
                httpOnly: true,
                maxAge: 1000 * 60 * 60 * 24                                  // 1 day session expiration
            }
        }));


        app.use(function (req, res, next) {
            res.locals.successMessage = req.session.successMessage;
            delete req.session.successMessage;
            next();
        });
        
        app.use('/', routes);

        app.use(function (req, res) {
            res.status(404).render('error', { errorMessage: 'Page not found' });
        });

        //connection
        app.listen(port, function() {
            console.log(`Server running at: http://:` + port);
        });
    })
    .catch(function (err) {
        console.error(`MongoDB connection error:`, err);
    });
