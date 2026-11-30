const AsyncStorage = require('@react-native-community/async-storage').default;
const { createStatePersist } = require('./createStatePersist');

const persist = createStatePersist(AsyncStorage);
exports.useStatePersist = persist.useStatePersist;
exports.getStatePersist = persist.getStatePersist;
exports.setStatePersist = persist.setStatePersist;
exports.removeStatePersist = persist.removeStatePersist;
exports.clearStatePersist = persist.clearStatePersist;
exports.debugStatePersist = persist.debugStatePersist;
