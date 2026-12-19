const mongoose = require('mongoose')
const config = require('config')
const dns = require("dns");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function ConnectDB() {

    try{
        await mongoose.connect(config.get('db.url'));

        console.log('connected to mongoose ')
    } catch (error) {
        console.error('error connecting to mongoose', error);
        process.exit(1);
    }



}
    
module.exports= ConnectDB;