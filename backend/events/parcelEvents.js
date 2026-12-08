import { EventEmitter } from 'events';

class ParcelEvents extends EventEmitter {}

const parcelEvents = new ParcelEvents();

export default parcelEvents;
