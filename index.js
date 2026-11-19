const dotenv = require(`dotenv`);
const express = require(`express`);
const bodyParser = require(`body-parser`);
const fs = require(`fs`);
const hbs = require(`hbs`);
const session = require(`express-session`);
const database = require('./models/db.js');
const routes = require('./routes/routes.js');

const db = require('./models/db.js'); 

const app = express();

// Necessary setups so HTML forms can submit data to the Express server
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || `rente-secret`,
    resave: false,
    saveUninitialized: false
}));
app.use(express.static(`public`));

app.set(`view engine`, `hbs`);

// Register all partials 
hbs.registerPartials(__dirname + '/views/partials');

// Helper to format numbers to a fixed number of decimals
hbs.registerHelper('toFixed', function (value, decimals) {
    const num = Number(value);
    if (isNaN(num)) return value;
    return num.toFixed(decimals || 1);
});

// Helper for equality checks in templates
// (Handlebars can't call helpers with hyphens directly, so we also register a camelCase alias)
function equalityHelper(a, b) {
    return a === b;
}
hbs.registerHelper('equality-stuff', equalityHelper);
hbs.registerHelper('equalityStuff', equalityHelper);

// Register additional header/footer partials used by some pages
hbs.registerPartial('header-payment', fs.readFileSync(__dirname + '/views/payment/header-payment.hbs', 'utf8'));
hbs.registerPartial('reusable-footer', fs.readFileSync(__dirname + '/views/footerPages/reusable-footer.hbs', 'utf8'));

dotenv.config();
port = process.env.PORT;
hostname = process.env.HOSTNAME;

// MongoDB connection (via models/db.js)
database.connect()
    .then(function () {
        console.log(`MongoDB connected`);
    })
    .catch(function (err) {
        console.error(`MongoDB connection error:`, err);
    });

app.use('/', routes);


//connection
app.listen(port, hostname, function() {
    console.log(`Server running at: `);
    console.log(`http://` + hostname + `:` + port);
});