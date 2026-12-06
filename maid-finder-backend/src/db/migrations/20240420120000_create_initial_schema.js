/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema
    .createTable('users', function (table) {
      table.increments('id').primary();
      table.string('name', 255).notNullable();
      table.string('email', 255).notNullable().unique();
      table.string('password_hash', 255).notNullable();
      table.string('role', 50).notNullable(); // 'customer' or 'maid'
      table.timestamps(true, true);
    })
    .createTable('maids_profile', function (table) {
      table.increments('id').primary();
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('availability_status', 50).notNullable().defaultTo('unavailable');
      table.string('location', 255); // Can store "lat,lon" or address
      table.timestamps(true, true);
    })
    .createTable('bookings', function (table) {
      table.increments('id').primary();
      table.integer('customer_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.integer('maid_id').unsigned().notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('job_status', 50).notNullable(); // e.g., 'pending', 'accepted', 'rejected', 'active', 'completed'
      table.datetime('start_time');
      table.datetime('end_time');
      table.timestamps(true, true);
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('bookings')
    .dropTableIfExists('maids_profile')
    .dropTableIfExists('users');
};