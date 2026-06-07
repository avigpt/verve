import { Sequelize } from 'sequelize';
import CONFIG from '../config';

const db = new Sequelize('tlm', '', '', {
    storage: CONFIG.DATABASE_PATH, // TODO: configure this path for database storage location.
    dialect: 'sqlite',
    logging: false,
});

export default db;
