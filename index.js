const dotenv = require(`dotenv`);
const express = require(`express`);
const bodyParser = require(`body-parser`);
const hbs = require(`hbs`);

//const db = require('./models/db.js'); TODO: change to actual db file path
//TODO: change html files to hbs 

const app = express();
app.use(bodyParser.urlencoded({extended: false}));
app.use(express.static(`public`));

app.set(`view engine`, `hbs`);

dotenv.config();
port = process.env.PORT;
hostname = process.env.HOSTNAME;

app.get('/', function(req,res){
    res.render('landing/index'); 
});


//connection
app.listen(port, hostname, function() {
    console.log(`Server running at: `);
    console.log(`http://` + hostname + `:` + port);
});