const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');
const project = path.dirname(module.filename);
const config = getDefaultConfig(project);
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = ['cellar', 'design', '.cxx'].map(dir => new RegExp(`^${escape(path.resolve(project, '..', dir))}[/\\\\].*`));
module.exports = config;
