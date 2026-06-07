import { DataTypes, Model } from 'sequelize';
import db from '../database.config';

interface TelemetryAttributes {
    sessionId: string;
    eventType: string;
}

export class TelemetryInstance extends Model<TelemetryAttributes> {}

TelemetryInstance.init(
    {
        sessionId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        eventType: {
            type: DataTypes.STRING,
            allowNull: false
        }
    },
    {
        sequelize: db,
        tableName: 'telemetry',
    }
);
