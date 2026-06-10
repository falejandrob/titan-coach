/* eslint-disable no-unused-vars */
import React from 'react';
import { motion } from 'framer-motion';

export const BentoCard = ({ children, className = '', hover = true, delay = 0, ...props }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.23, 1, 0.32, 1] }}
      className={`bento-card p-6 ${hover ? 'hover:scale-[1.01]' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};
