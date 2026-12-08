import {defineField, defineType} from "sanity";
import {imageOptions} from "./imageOptions";

export const travelMagnetType = defineType({
    name: 'travelMagnet',
    type: 'document',
    title: 'Travel Magnet',
    fields: [
        defineField({
            name: 'title',
            type: 'string',
        }),
        defineField({
            name: 'image',
            type: 'image',
            options: imageOptions,
        }),
        defineField({
            name: 'journey',
            type: 'reference',
            to:[{ type: 'journey' }]
        }),
        defineField({
            name: 'isNew',
            type: 'boolean',
            title: 'New',
            description: 'Shows a "NEW" badge on this magnet in the collection.',
            initialValue: false,
        }),
    ]
});